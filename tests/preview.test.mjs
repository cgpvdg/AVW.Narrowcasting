import {test} from 'node:test';
import assert from 'node:assert/strict';
import {previewPlaylist} from '../public/preview.js';
test('agenda-only preview shows the activity in the sidebar, not as a slide',()=>{const event={id:'agenda',type:'event',title:'Training',show_as_slide:false,event_at:'2026-12-01'};const result=previewPlaylist(event);assert.deepEqual(result.slides,[]);assert.equal(result.events[0].id,event.id)});
test('preview shows unsaved draft of a past event, ignoring publication filters',()=>{
 const draft={id:'event',type:'event',title:'Nog niet opgeslagen',published:0,event_at:'2000-01-01',end:'2000-01-02'};
 const result=previewPlaylist(draft,[{...draft,title:'Oude opgeslagen titel',published:1}]);
 assert.deepEqual(result.slides,[draft]);assert.equal(result.events[0].title,draft.title);
});
test('sponsor preview shows the selected draft in the sponsor area',()=>{
 const draft={id:'sponsor',type:'sponsor',title:'Nieuwe sponsor',published:0};
 const result=previewPlaylist(draft);assert.deepEqual(result.sponsors,[draft]);assert.deepEqual(result.slides,[]);
});
