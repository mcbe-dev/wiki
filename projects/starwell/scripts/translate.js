// ItemStack.nameTag accepts a plain string. Resolve it before sending the slot.
export function translator(dictionary,locale) {
  const selected=/^ko(?:[_-]|$)/i.test(locale) ? dictionary.ko_KR : dictionary.en_US;
  return (key,...args)=>{
    const template=selected[key] ?? dictionary.en_US[key];
    if(template===undefined) throw Error("Missing Starwell string "+key);
    return template.replace(/\{(\d+)\}/g,(_,index)=>String(args[Number(index)]));
  };
}
