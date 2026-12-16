(function(){
var EXEC='https://script.google.com/macros/s/AKfycbz9lULMx76SVVegi2aYjcLBG0IYQQnBX-zu9_4dwG4KneRFi284sWhyvHO2HBcrfzLtAw/exec';
var TOK={'ياسر':'Nv5wCO3Eur2B','شاكر':'W13n93xr55te','عبد الحميد المنصوري':'HDDtvWcPudpX','هشام':'Anox2cHvyP7V','أشرف':'ZGZV446YIrix','إنسان':'XnPGMvNSWttp','هالة':'iXe3mnqSGbkv','رحاب':'Ow5K9starXCy','أحلام':'texjEXtFYRx3','فاتن':'lYxL6JhI1Kly'};
function go(){
 var btn=document.getElementById('send');
 if(!btn) return;
 btn.onclick=function(){
  var req=tpGetReq(),any=false;
  Object.keys(req).forEach(function(k){if(Number(req[k])>0)any=true});
  if(!any){alert('اكتب عدد النسخ المطلوبة جنب المرحلة الأول');return}
  var items=[];
  tpSectRows(TP_PAGE).forEach(function(r){var v=Number(req[tpRowKey(r.st,r.sb)])||0;if(v>0)items.push({stage:r.st,subject:r.sb||'',copies:v})});
  if(!items.length){alert('اكتب عدد النسخ المطلوبة جنب المرحلة الأول');return}
  var hint=document.getElementById('hint');
  var wa='https://wa.me/'+TP_SHOP+'?text='+encodeURIComponent(tpMsg());
  btn.disabled=true;
  if(hint){hint.style.display='';hint.textContent='ببعت الطلب للمحل...'}
  var done=false;
  window.__tpOrder=function(resp){
   done=true;btn.disabled=false;
   if(resp&&resp.ok){
    if(hint)hint.innerHTML='تم إرسال الطلب للمحل ✓<br><a href="'+wa+'" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;padding:6px 10px;border-radius:8px;background:#25D366;color:#fff;text-decoration:none;font-weight:bold">إرسال نسخة على واتساب</a>';
   } else {
    if(hint)hint.innerHTML='مش قادر أسجّل الطلب دلوقتي — <a href="'+wa+'" target="_blank" rel="noopener">ابعته على واتساب</a>';
   }
  };
  var qs='k='+encodeURIComponent(TOK[TP_PAGE.n]||'')+'&a=order&items='+encodeURIComponent(JSON.stringify(items))+'&callback=__tpOrder&t='+Date.now();
  var sc=document.createElement('script');
  sc.src=EXEC+'?'+qs;
  sc.onerror=function(){if(!done){btn.disabled=false;if(hint)hint.innerHTML='النت قطع — <a href="'+wa+'" target="_blank" rel="noopener">ابعته على واتساب</a>'}};
  document.head.appendChild(sc);
 };
}
setTimeout(go,0);
})();
