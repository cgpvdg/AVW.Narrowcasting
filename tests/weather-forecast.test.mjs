import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forecastDays} from '../public/weather-forecast.js';
test('forecast retains temperature ranges and zero rain, restricts icons to provider',()=>{const days=forecastDays({days:[{date:'2026-11-27',min:'2/5',max:'5/8',rain:0,icon:'https://cdn.buienradar.nl/icon.png'},{date:'2026-11-28',rain:130,icon:'https://other.example/icon.png'}]});assert.equal(days[0].min,'2/5');assert.equal(days[0].rain,0);assert.equal(days[1].rain,100);assert.equal(days[1].icon,'')});
test('forecast handles missing data and limits display to five days',()=>{assert.deepEqual(forecastDays(null),[]);assert.equal(forecastDays({days:Array.from({length:7},()=>({date:'2026-11-27'}))}).length,5)});
