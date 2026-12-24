/* Flags writing patterns that make posts read as AI-written. Runs fully in the browser. */
window.HumanCheck=(function(){
  const R=[
    [/—|–/g,"Long dash","People rarely type these. Use a comma or a full stop."],
    [/\bdelv(e|es|ing)\b/gi,"\"Delve\"","Classic AI word."],
    [/\b(in today's|in the ever[- ]evolving|fast[- ]paced (world|landscape))\b/gi,"Stock opener","Sounds like a template."],
    [/\b(game[- ]?changer|revolutioni[sz](e|es|ed|ing)|unlock(ing)? the (power|potential)|next[- ]level|paradigm shift)\b/gi,"Hype phrase","Overused and empty."],
    [/\b(seamless(ly)?|robust|cutting[- ]edge|state[- ]of[- ]the[- ]art|leverag(e|ing)|harness(ing)?|elevate|empower(ing)?|streamline)\b/gi,"Corporate word","Swap for a plain verb."],
    [/\b(navigat(e|ing) the (landscape|complexities)|testament to|tapestry|realm|landscape of)\b/gi,"AI imagery","Nobody talks like this."],
    [/\b(furthermore|moreover|additionally|in conclusion|ultimately)\b/gi,"Essay connector","Too formal for a post."],
    [/\b(it'?s not just [^.,]{1,40}[,;] it'?s|not only [^.]{1,40} but also)\b/gi,"\"Not just X, it's Y\"","A very common AI sentence shape."],
    [/\b(let'?s dive in|buckle up|here'?s the kicker|the best part\?)\b/gi,"Filler hook","Cut it and start with the point."],
    [/#\w+(\s+#\w+){2,}/g,"Hashtag pile","Three or more hashtags reads as spam."],
    [/!{2,}/g,"Double !","Feels forced."],
    [/\b(crucial|pivotal|vital|essential) (role|to note)\b/gi,"Filler emphasis","Says nothing."]
  ];
  function check(text){
    const hits=[];
    R.forEach(([re,name,why])=>{const m=text.match(re);if(m)hits.push({name,why,count:m.length,examples:[...new Set(m.map(x=>x.trim()))].slice(0,3)})});
    const n=hits.reduce((a,h)=>a+Math.min(h.count,3),0);
    const score=Math.max(0,100-n*11);
    return {score,hits,label:score>=90?"Reads human":score>=70?"A few tells":"Reads like AI"};
  }
  function highlight(text){
    let h=text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
    R.forEach(([re])=>{h=h.replace(new RegExp(re.source,re.flags.includes("g")?re.flags:re.flags+"g"),m=>`<mark>${m}</mark>`)});
    return h;
  }
  return {check,highlight};
})();
