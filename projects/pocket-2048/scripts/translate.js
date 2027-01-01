export function translator(dictionary,locale) {
  const selected=/^ko(?:[_-]|$)/i.test(locale) ? dictionary.ko_KR : dictionary.en_US;
  return (key,...args)=>{
    const template=selected[key];
    if(template===undefined) throw Error("Missing Pocket 2048 string "+key);
    return template.replace(/\{(\d+)\}/g,(_,index)=>String(args[Number(index)]));
  };
}
