const numbers=['one','two','three','four','five','six','seven','eight','nine','ten'];
const ordinals=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'];
const digits='一二三四五六七八九十';
export function versionRequest(text){
 const s=text.trim().toLowerCase().replace(/[.!。！吧]+$/,'').replace(/^please +/,'')
  .replace(/\b(?:the )?([a-z]+) version\b/g,(phrase,word)=>ordinals.includes(word)?'v'+(ordinals.indexOf(word)+1):phrase);
 const m=s.match(/^(?:(?:go back to|back to|return to|use|keep|switch to|revert to|restore|还是|用|回到|返回|改回|基于|切回|选|颜色用|色调用|色彩用|配色用|构图用|(?:use |keep |take |borrow )?(?:the )?(?:colou?rs?|framing) (?:from|of))\s*)?(第|v(?:ersion)?\s*)?(\d+|[一二三四五六七八九十]|one|two|three|four|five|six|seven|eight|nine|ten)(版(?:的?(?:颜色|色调|色彩|构图))?| (?:framing|colou?rs?))?$/);
 if(!m||(!m[1]&&!m[3]))return null;
 const n=Number(m[2])||numbers.indexOf(m[2])+1||digits.indexOf(m[2])+1;
 return {index:n-1,color:/色|colou?r/.test(s)}
}

// Accept only complete instructions. Unknown phrases and negations must not become edits.
const english=[
 [/^(?:lighten|brighten|brighter|lighter|increase (?:the )?(?:exposure|brightness)|raise (?:the )?exposure)$/, '提亮'],
 [/^(?:darken|darker|(?:decrease|lower|reduce) (?:the )?(?:exposure|brightness))$/, '压暗'],
 [/^(?:warm|warmer|warm up|warmer tones?)$/, '暖一点'],
 [/^(?:cool|cooler|colder|cool down|cooler tones?)$/, '冷一点'],
 [/^(?:b&w|bw|black (?:and|&) white|black-and-white|gr[ae]yscale|monochrome)$/, '转成黑白'],
 [/^(?:(?:keep|restore|back to|revert to) )?(?:in )?(?:full )?colou?r$/, '保留彩色'],
 [/^(?:crop(?: to| as| into)? (?:a )?)?(?:square(?: crop)?|1:1)$/, '裁成正方形'],
 [/^(?:uncrop|no crop|do not crop|don['’]t crop|(?:keep |restore )?(?:the )?(?:landscape|wide|original (?:framing|crop|composition|aspect ratio)))$/, '保留原构图'],
 [/^(?:preview(?: only| first)?|(?:send|show)(?: me)? (?:a |the )?(?:proof|preview)(?: first| only)?)$/, '先发预览'],
 [/^(?:stop|cancel|no (?:more )?(?:edits|changes)|skip|leave (?:as is|unchanged)|keep as is|do not edit|don['’]t edit)$/, '不用修了'],
 [/^(?:original|(?:send|give me) (?:the )?original(?: only)?)$/, '直接给原片'],
 [/^(?:no text|don['’]t add text)$/, '不要加字'],
 [/^remove (?:the )?(?:runner|person|passerby) on the right$/, '去掉右侧路人'],
 [/^(?:keep|leave) (?:the )?(?:runner|person|passerby) on the right$/, '保留右侧路人'],
 [/^(?:no skin smoothing|keep skin texture)$/, '不要磨皮'],
 [/^smooth (?:the )?skin$/, '轻微磨皮'],
 [/^retouch$/, '精修']
];
export function editPhrase(text){
 const raw=text.trim().replace(/[.!。！]+$/,'');
 const s=raw.toLowerCase().replace(/^(?:please |actually |instead |try |make |turn |convert |both |all |the photo |it |the image |this |a bit |a little |slightly |to )+/,'')
  .replace(/\b(keep|warm|cool|crop) it /,'$1 ').replace(/(?: please| instead| both| a little| a bit| it)+$/,'');
 const color=s.match(/^(?:keep|isolate) (?:only )?(red|green|blue|yellow)(?: only)?$/);
 if(color)return '只保留'+({red:'红',green:'绿',blue:'蓝',yellow:'黄'})[color[1]];
 return english.find(([re])=>re.test(s))?.[1]||raw
}
export function splitEdits(text){
 return text.replace(/black and white/gi,'B&W').replace(/([.!])\s+(?=[a-z])/gi,',').split(/[，,、；;]|然后|并且|\s+(?:and(?: then)?|then)\s+/i).map(s=>s.trim()).filter(Boolean)
}
