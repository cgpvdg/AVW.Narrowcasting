import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contentFields} from '../public/editor-fields.js';
test('activity fields only appear for activities',()=>{assert.equal(contentFields('news').event_at,false);assert.equal(contentFields('event').event_at,true);assert.equal(contentFields('event').location,true)});
test('agenda-only activity hides slide content but keeps activity details',()=>{const fields=contentFields('event','standard',false);for(const name of ['body','media','duration','layout'])assert.equal(fields[name],false);for(const name of ['event_at','location','show_as_slide'])assert.equal(fields[name],true);assert.equal(contentFields('event','standard',true).body,true)});
test('images and videos omit body text, video omits unused slide duration',()=>{assert.equal(contentFields('image').body,false);assert.equal(contentFields('video').duration,false);assert.equal(contentFields('image').media,true)});
test('automatic pages omit manual content; sponsor records omit layout and duration',()=>{for(const layout of ['sponsors','news-only','weather-only']){const fields=contentFields('news',layout);assert.equal(fields.type,false);assert.equal(fields.media,false);assert.equal(fields.body,false)}assert.equal(contentFields('sponsor').layout,false);assert.equal(contentFields('sponsor').duration,false)});
