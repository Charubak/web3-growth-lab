/* Connect your own AI. Keys stay in this browser (localStorage) and calls go straight to the provider. */
(function(){
  const PROVIDERS={
    anthropic:{name:"Claude",model:"claude-sonnet-5-6",keyHint:"sk-ant-...",img:false,where:"console.anthropic.com"},
    openai:{name:"ChatGPT",model:"gpt-5-mini",imgModel:"gpt-image-1",keyHint:"sk-...",img:true,where:"platform.openai.com"},
    gemini:{name:"Gemini",model:"gemini-2.5-flash",imgModel:"gemini-2.5-flash-image",keyHint:"AIza...",img:true,where:"aistudio.google.com"}
  };
  const LS="w3gl_ai";
  const get=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return {}}};
  const set=v=>localStorage.setItem(LS,JSON.stringify(v));
  function cfg(){const c=get();return c.provider&&c.key?c:null}

  async function text(prompt,{system="",maxTokens=1500,json=false}={}){
    const c=cfg(); if(!c) throw new Error("Connect your AI first.");
    const P=PROVIDERS[c.provider], model=c.model||P.model;
    if(c.provider==="anthropic"){
      const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":c.key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model,max_tokens:maxTokens,system:system||undefined,messages:[{role:"user",content:prompt}]})});
      const d=await r.json(); if(!r.ok) throw new Error(d.error?.message||("Claude error "+r.status));
      return d.content.map(b=>b.text||"").join("");
    }
    if(c.provider==="openai"){
      const msgs=[]; if(system) msgs.push({role:"system",content:system}); msgs.push({role:"user",content:prompt});
      const body={model,messages:msgs}; if(json) body.response_format={type:"json_object"};
      const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+c.key},body:JSON.stringify(body)});
      const d=await r.json(); if(!r.ok) throw new Error(d.error?.message||("OpenAI error "+r.status));
      return d.choices[0].message.content;
    }
    if(c.provider==="gemini"){
      const body={contents:[{role:"user",parts:[{text:prompt}]}]};
      if(system) body.systemInstruction={parts:[{text:system}]};
      if(json) body.generationConfig={responseMimeType:"application/json"};
      const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c.key},body:JSON.stringify(body)});
      const d=await r.json(); if(!r.ok) throw new Error(d.error?.message||("Gemini error "+r.status));
      return (d.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("");
    }
  }

  async function image(prompt,{size="1024x1024"}={}){
    const c=cfg(); if(!c) throw new Error("Connect your AI first.");
    const P=PROVIDERS[c.provider];
    if(!P.img) throw new Error("Claude doesn't make images. Connect ChatGPT or Gemini for visuals.");
    const model=c.imgModel||P.imgModel;
    if(c.provider==="openai"){
      const r=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+c.key},body:JSON.stringify({model,prompt,size,n:1})});
      const d=await r.json(); if(!r.ok) throw new Error(d.error?.message||("OpenAI error "+r.status));
      const x=d.data[0]; return x.b64_json?("data:image/png;base64,"+x.b64_json):x.url;
    }
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c.key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseModalities:["IMAGE","TEXT"]}})});
    const d=await r.json(); if(!r.ok) throw new Error(d.error?.message||("Gemini error "+r.status));
    const p=(d.candidates?.[0]?.content?.parts||[]).find(p=>p.inlineData);
    if(!p) throw new Error("No image came back. Try another prompt.");
    return "data:"+p.inlineData.mimeType+";base64,"+p.inlineData.data;
  }

  function parseJSON(t){
    const m=t.match(/```(?:json)?\s*([\s\S]*?)```/); if(m) t=m[1];
    const a=t.indexOf("{"),b=t.lastIndexOf("}"); if(a>=0&&b>a) t=t.slice(a,b+1);
    return JSON.parse(t);
  }

  /* Panel: <div data-ai-panel data-needs-image="1"></div> */
  function mount(el){
    const needImg=el.dataset.needsImage==="1";
    const render=()=>{
      const c=get(), on=!!(c.provider&&c.key), def=needImg?"openai":"anthropic", P=PROVIDERS[c.provider||def];
      el.className="ai";
      el.innerHTML=on?`
        <h3><span class="on">●</span> Connected to ${PROVIDERS[c.provider].name}</h3>
        <p class="note" style="margin-top:6px">Your key is saved only in this browser. Runs use your own credits.${needImg&&!PROVIDERS[c.provider].img?" Claude can't make images, so connect ChatGPT or Gemini for visuals.":""}</p>
        <div class="row" style="margin-top:12px"><button class="btn line sm" data-x="edit">Change</button><button class="btn line sm" data-x="off">Disconnect</button></div>`
      :`
        <h3>Connect your AI to run it on your own project</h3>
        <p class="note" style="margin-top:6px">Pick your AI, paste your API key, and the tool runs on your credits. The key stays in this browser and goes only to the AI company you pick. Nothing passes through this site.</p>
        <div class="chips" style="margin-top:14px">${Object.entries(PROVIDERS).map(([k,p])=>`<button class="chip ${k===(c.provider||def)?"on":""}" data-p="${k}">${p.name}${needImg&&!p.img?" (text only)":""}</button>`).join("")}</div>
        <span class="lbl">API key</span>
        <input type="password" placeholder="${P.keyHint}" data-k autocomplete="off">
        <details style="margin-top:10px"><summary class="note" style="cursor:pointer">Model (optional)</summary><input type="text" data-m placeholder="${P.model}" style="margin-top:8px"></details>
        <div class="row" style="margin-top:14px"><button class="btn blue sm" data-x="save">Connect</button><span class="note">Get a key at ${P.where}</span></div>`;
      el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{set({...get(),provider:b.dataset.p,key:""});render()});
      const s=el.querySelector('[data-x="save"]');
      if(s) s.onclick=()=>{const k=el.querySelector("[data-k]").value.trim(); if(!k) return; const m=el.querySelector("[data-m]").value.trim(); set({provider:get().provider||(needImg?"openai":"anthropic"),key:k,model:m||undefined}); render(); document.dispatchEvent(new Event("ai-change"))};
      const e=el.querySelector('[data-x="edit"]'); if(e) e.onclick=()=>{set({provider:get().provider});render();document.dispatchEvent(new Event("ai-change"))};
      const o=el.querySelector('[data-x="off"]'); if(o) o.onclick=()=>{localStorage.removeItem(LS);render();document.dispatchEvent(new Event("ai-change"))};
    };
    render();
  }
  document.addEventListener("DOMContentLoaded",()=>document.querySelectorAll("[data-ai-panel]").forEach(mount));
  window.W3AI={text,image,cfg,parseJSON,PROVIDERS,connected:()=>!!cfg(),canImage:()=>{const c=cfg();return !!(c&&PROVIDERS[c.provider].img)}};
})();
