export function contentFields(type,layout='standard',showAsSlide=true){
 const automatic=['sponsors','news-only','weather-only'].includes(layout);
 const agendaOnly=type==='event'&&!showAsSlide;
 return {type:!automatic,layout:type!=='sponsor'&&!agendaOnly,show_as_slide:!automatic&&type==='event',body:!automatic&&!agendaOnly&&['news','event'].includes(type),media:!automatic&&!agendaOnly,event_at:!automatic&&type==='event',location:!automatic&&type==='event',duration:!agendaOnly&&type!=='sponsor'&&type!=='video'};
}
export function setupEditorFields(form){
 const update=()=>{
  const fields=contentFields(form.elements.type.value,form.elements.layout.value,form.elements.show_as_slide.checked);
  for(const [name,visible] of Object.entries(fields)){
   const input=form.elements.namedItem(name);
   const wrapper=name==='media'?input.closest('.media-field'):input.closest('label');
   wrapper.hidden=!visible;
  }
 };
 form.elements.layout.addEventListener('change',update);
 form.elements.show_as_slide.addEventListener('change',update);
 update();
 return ()=>contentFields(form.elements.type.value,form.elements.layout.value,form.elements.show_as_slide.checked);
}
