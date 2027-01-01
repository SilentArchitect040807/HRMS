import test from 'node:test';
import assert from 'node:assert/strict';
import { AttendancePolicy as policy } from '../src/features/attendance/attendance-policy.js';
import { AttendanceBarcode as barcode } from '../src/features/attendance/barcode.js';

const at = time => new Date('2027-01-01T'+time+':00+05:30');
const record = {checkIn:'11:00 AM',checkInAt:at('11:00').toISOString(),workMode:'On-site',checkInKind:'Morning'};
const approval = {id:'A1',date:'2027-01-01',checkInReference:record.checkInAt,status:'Approved'};

test('IST morning and afternoon check-in windows', () => {
  for(const t of ['10:55','11:05','13:55','15:00','19:00']) assert.equal(policy.evaluate(at(t)).canScan,true,t);
  for(const t of ['10:54','11:06','13:54','19:01']) assert.equal(policy.evaluate(at(t)).canScan,false,t);
});
test('early checkout requires approval; full day opens at 6 PM', () => {
  assert.equal(policy.evaluate(at('13:54'),record).canScan,false);
  assert.equal(policy.evaluate(at('13:55'),record).canScan,false);
  assert.equal(policy.evaluate(at('17:59'),record,null,approval).canScan,true);
  assert.equal(policy.evaluate(at('17:59'),record,null,approval).statusForCheckout,'Half day');
  assert.equal(policy.evaluate(at('18:00'),record).canScan,true);
  assert.equal(policy.evaluate(at('18:00'),record).statusForCheckout,'Full day');
  assert.equal(policy.evaluate(at('18:00'),{...record,checkInKind:'Afternoon'}).statusForCheckout,'Half day');
  assert.equal(policy.evaluate(at('18:00'),{...record,checkOut:'6:00 PM'}).canScan,false);
});
test('attendance token works for all work modes, expires after 60 seconds', () => {
  const now=+at('11:00');
  for(const mode of ['On-site','Remote','Hybrid']){
    const token=barcode.create(mode,'Attendance',now);
    assert.equal(barcode.validate(token,now+59999).mode,mode);
    assert.equal(barcode.validate(token,now+59999).event,'Attendance');
    assert.match(barcode.svg(token),/Scannable Code 128/);
    assert.ok(barcode.validate(token,now+60000).error);
  }
});
test('record event is chosen by existing attendance, not the display device', () => {
  const now=at('11:00'), mode='Remote';
  const value=barcode.create(mode,'Attendance',+now);
  assert.equal(policy.validateScan(barcode.validate(value,+now),now,null,mode).event,'Check-in');
  const end=at('18:00'), r={...record,workMode:mode};
  const code=barcode.create(mode,'Attendance',+end);
  assert.equal(policy.validateScan(barcode.validate(code,+end),end,r,mode).event,'Checkout');
});
