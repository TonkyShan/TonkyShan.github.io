// Only bind the original template. User messages, filenames and form values stay verbatim.
export let en=false;
export function setLanguage(lang){en=lang==='en'}
export const t=(zh,english)=>en?english:zh;
const copy={
 检测连接:'Check connection','只发送测试信号，不计入使用和反馈。':'Sends a test signal only. Excluded from feedback and usage.',反馈:'Feedback',复制反馈:'Copy feedback',反馈与隐私:'Feedback & privacy',使用反馈:'Your experience','这次用得顺利吗？':'How did it go?',
 '选一个结果，只提交这一项。照片和消息留在本机。':'Only your selection is sent. Photos and messages stay on your device.',
 顺利完成:'Everything worked',卡在导入照片:'Trouble importing photos',卡在修图:'Trouble editing',卡在导出:'Trouble exporting',卡在分享审片:'Trouble sharing a proof',
 提交反馈:'Send feedback',参与匿名统计:'Allow anonymous counts',
 '可选，随时关闭。开启后按浏览器分别统计首次访问、导入、发起照片下载和跨日回访。只发送事件类别，不发送标识符、文件名或审片链接。关闭会清除本机计数标记。':'Optional. Count the first visit, import, photo download request and return on another day once per browser. Only event categories are sent, without IDs, filenames or review links. Turn off to clear local markers.',
 项目:'Projects',本机项目:'Local projects',项目名称:'Project name',保存项目:'Save project',打开项目:'Open a project',
 '保存当前暗房和交接台的照片、版本、消息和草稿。只在此浏览器手动保存，清除网站数据会删除项目。请另行备份原片。':'Manually save both the darkroom and brief, including photos, versions, messages and drafts. Clearing this browser’s site data deletes projects. Keep originals backed up.',
 局部修图:'Retouch','发审片 ↗':'Share ↗',分享审片:'Share for review',效果预览:'Preview','下载审片文件 ↓':'Save review file ↓',复制审片链接:'Copy review link',
 '链接包含这张压缩预览，持有者可查看和转发，无法撤回。请勿分享敏感照片。':'Anyone with the link can view and forward this compressed preview. Access cannot be revoked. Avoid sensitive photos.',
 '对方可点图标注、确认，再把反馈发回给你。聊天软件截断长链接时，请发送审片文件。':'Reviewers can pin comments and send their decision back manually. If chat cuts off the link, send the review file.',
 导入照片:'Import',添加照片:'Add photos',文件:'files',导出文件:'Export files',看原片:'Original',去暗房微调:'Refine in darkroom','下载 JPG ↓':'Save JPG ↓','用此版 ↗':'Use version ↗',
 '返回 ShanTianQi 博客':'Back to ShanTianQi',概览:'Overview',暗房:'Darkroom',样片:'Examples',使用说明:'Guide',交接台:'Briefs',
 '41 秒演示':'Walkthrough',关闭演示:'Close video',带字幕的无声演示:'Captioned walkthrough','FrameBrief · 数码暗房':'FrameBrief · Digital darkroom',
 '冈仁波齐日出，摄影 Weichao Deng':'Sunrise over Mount Kailash by Weichao Deng',原片:'Original','左右拖动，左侧原片，右侧效果':'Slide to compare. Original on the left, edit on the right.',
 查看照片:'Photo viewer','从照片取色，只保留相近的颜色':'Keep only colors close to a sampled point',取色:'Pick color',对比:'Compare','查看实际像素，拖动画面平移':'Actual pixels. Drag to pan.',全屏看图:'Full screen',
 暗房修改历史:'Edit history',修改记录:'History',返回样片:'Examples','换照片 ↗':'Open photo ↗',选择版本:'Select a version',
 '例如，提亮一点，冷一点':'Try “brighter, cooler”',修改要求:'Describe an edit',添加版本:'Add version',提亮:'Brighter',暖一点:'Warmer',黑白:'B&W',裁方形:'Square',不裁:'Uncrop',
 组合版本:'Mix versions','导出 JPG':'Save JPG','交接单 TXT ↓':'Notes ↓','仅在本机处理 · 点「项目」保存':'Local edits · Save in Projects',
 '回看每一版，自由组合构图与色彩。':'Keep the framing. Borrow the color.',打开照片:'Open photo',播放改稿:'Replay edits',播放修改过程:'Play edits',拖动回看版本:'Scrub through versions',向下滚动:'Scroll',
 '松开照片，进入暗房':'Drop your photo to start editing','哪一句，才是最后的要求？':'Which edit did they settle on?','播放演示　▷':'Replay edits  ▷',
 查看样片:'View examples',效果:'After',上一组样片:'Previous example',下一组样片:'Next example',放大查看样片:'Enlarge example',
 '样片，可横滑或按左右方向键切换':'Swipe or use the arrow keys to change examples','拖动分界线，左边原片，右边效果':'Drag to compare the original on the left with the edit on the right',
 查看路人相关的改口:'Review the change about the runner','此样片为预制效果。自己的照片可在「局部修图」里涂抹消除。':'Prepared example. Open Retouch to brush away small objects in your photo.',
 切换样片:'Choose an example',核对样片的修图要求:'Review the edit requests',修图要求:'Edit requests',客户原话:'Messages',试改最后一句:'Edit last line',
 '选择一条原话，查看当时的要求':'Select a message to see the edits at that point',最后一句修图反馈:'Last edit request','比如，右侧路人去掉吧':'Try “Remove the runner on the right”',
 恢复原句:'Reset',取消:'Cancel',应用:'Apply',核对完整清单:'Review full brief',新建:'New',交接单:'brief',导出:'Export',清单:'brief',切换示例:'Switch examples',示例:'Example',客户消息:'Messages',
 放大查看构图:'Enlarge preview',手动核对:'Edit',预览构图:'Preview crop',横版:'Landscape',方形:'Square',确认构图:'Confirm crop',复制问题:'Copy question',按处理状态筛选:'Filter by status',复制全部问题:'Copy questions',照片列表:'Photos',
 '保留底版的构图和曝光，只借用另一版的色温和色彩效果。':'Keep the framing and exposure from one version and use the color settings from another.',
 构图与曝光:'Framing and exposure',色彩来自:'Color from',生成新版本:'Create version',选择示例:'Choose an example',关闭:'Close',
 '只粘贴脱敏后的客户原话，每条消息一行。':'Remove personal details. Use one message per line with the photo ID.',对话原文:'Messages',
 '例如\n10:05 C108 提亮一点。\n10:08 C108 保留横版。':'10:05 C108 Make it brighter.\n10:08 C108 Keep the original framing.',
 照片编号:'Photo IDs',选填:'Optional','用空格或顿号分隔，如 A/0017、B/0017':'Separate with spaces, e.g. A/0017 B/0017',
 清空输入:'Clear','整理交接单 →':'Create brief →','仅在本机处理，离开前请保存项目或导出。':'Processed locally. Save a project or export before leaving.',
 导出交接单:'Export brief',复制清单:'Copy brief','下载 TXT ↓':'Save TXT ↓',
 '打开 JPG、PNG、WebP 或 AVIF 照片，输入“提亮一点，冷一点”或“裁成方形”。还可以调暗、调暖、转黑白、恢复彩色、取消裁切或点选取色。在「局部修图」中涂抹消除小杂物、调整局部曝光或更换背景。每次生成新版本前请检查效果。':'Open a JPG, PNG, WebP or AVIF and try “brighter, cooler” or “crop square”. You can also darken, warm, switch to black and white, restore color, uncrop or pick a color. Use Retouch to brush out distractions, adjust local exposure or replace the background. Check the result before creating a version.',
 '点选版本可回看。试试“还是第一版”，再输入“颜色用第三版”，或点「组合版本」。导出 JPG 和清单时以选中版本为准。':'Select a version to revisit it. Try “Go back to version one” and then “Keep the color from V03”, or use Mix versions. JPG and notes export the selected version.',
 '点击客户原话，查看当时的要求。按住照片可放大。海岸去路人的效果由预制的 AI 局部补图演示。样片中的客户对话均为虚构。':'Select a message to replay an edit. Hold the photo to zoom in. The beach example uses a prepared AI fill to remove the runner. All sample messages are fictional.',
 '导入一组照片，按时间顺序粘贴脱敏的中英文反馈。每条带文件名，或用“全部提亮”调整整组。可省略扩展名，重名时请写全名。也可以只整理文字。':'Import photos and paste anonymized feedback in order. Include one filename per line, or try “All photos brighter”. Use the extension for duplicate names. Text-only briefs work too.',
 '点选照片核对原片和效果，也可以去暗房微调，再点「用此版」带回交接台。TXT 含全部分组。ZIP 只收录匹配成功且能完成调整的 JPG，待确认、已取消、仅预览和需人工处理的项目会跳过。':'Compare edits with the original. Refine in the darkroom and choose Use version to bring it back. TXT includes all groups. The JPG archive skips pending, cancelled, preview-only, unmatched and unsupported work.',
 '本地按短语和规则判断，不能理解所有口语，请检查原话。在「项目」中手动保存并重新打开。点「发审片」分享一张压缩预览，标注意见需要手动发回。':'Local rules recognize common phrases. Check the original messages before delivery. Use Projects to save and reopen work in this browser. Share a compressed proof and ask the reviewer to send back their notes.',
 人工核对:'Review',文件名:'Filename',处理状态:'Status','待确认 · 暂停':'Pending · On hold',可交接:'Ready','保留 / 取消':'No edits',确认后的操作:'Confirmed edits',底片版本和保留项:'Base version and constraints',需要问客户的问题:'Question for the client',保存核对结果:'Save review',
 '点选原话回看修改，按住照片放大。到交接台批量调整自己的照片。':'Select a message to replay the edit. Hold to zoom. Batch edit your own photos in Briefs.',摄影作品与来源:'Photography and credits',
 '实拍作品来自':'Photos from','，对话为虚构示例。海滩样片使用预制的 AI 局部补图演示去除跑者。':'. Messages are fictional. The beach example uses a prepared AI fill to remove the runner.',
 '轮到你的照片了。':'Your photos, your call.','导入一组照片，按文件名匹配客户反馈。':'Import your photos and match feedback by filename.','消息仅在本机处理，离开前请保存项目或导出。':'Messages stay local. Save a project or export before leaving.',打开交接台:'Open briefs','返回概览 ↑':'Back to top ↑'
};
export function setupLanguage(){
 const attrs=['aria-label','title','alt','placeholder'];
 const bindings=[];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  if(node.nodeType===3){
   const raw=node.data,zh=raw.trim();
   if(Object.hasOwn(copy,zh))bindings.push(()=>node.data=t(raw,raw.replace(zh,copy[zh])));
  }else for(const key of attrs){
   const zh=node.getAttribute(key);
   if(zh&&Object.hasOwn(copy,zh))bindings.push(()=>node.setAttribute(key,t(zh,copy[zh])));
  }
 }
 const buttons=document.querySelectorAll('.language');
 const update=lang=>{
  setLanguage(lang);
  document.documentElement.lang=t('zh-CN','en');
  for(const bind of bindings)bind();
  for(const b of buttons){
   b.lang=t('en','zh-CN');b.textContent=t('EN','中文');
   b.title=t('Switch to English','切换到中文')
  }
 };
 const url=new URL(location.href);
 let saved;
 try{saved=localStorage.getItem('framebrief.language')}catch{}
 const requested=url.searchParams.get('lang');
 update([requested,saved].find(v=>v==='en'||v==='zh')||(/^zh/i.test(navigator.language)?'zh':'en'));
 for(const b of buttons)b.onclick=()=>{
  const lang=t('en','zh');
  try{localStorage.setItem('framebrief.language',lang)}catch{}
  const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(history.state,'',url);
  update(lang);
  document.dispatchEvent(new Event('framebrief:language'))
 }
}
