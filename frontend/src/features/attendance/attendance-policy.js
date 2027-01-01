'use strict';
// This preview uses browser-local data and office time. Production must enforce these rules on the API.
const AttendancePolicy=(()=>{
  const zone='Asia/Kolkata';
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function parts(now=new Date()){
    const p=Object.fromEntries(formatter.formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return {date:p.year+'-'+p.month+'-'+p.day,year:Number(p.year),month:Number(p.month)-1,day:Number(p.day),minutes:Number(p.hour)*60+Number(p.minute)};
  }
  function minutes(value){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value)))return NaN;const [h,m]=value.split(':').map(Number);return h*60+m;}
  function label(m){const h=Math.floor(m/60);return (h%12||12)+':'+String(m%60).padStart(2,'0')+' '+(h>=12?'PM':'AM');}
  function shortLeaveDetails(leave,date){
    if(!leave||leave.status!=='Approved'||leave.date!==date)return null;
    const start=minutes(leave.start),end=minutes(leave.end),duration=end-start;
    if(!Number.isFinite(duration)||duration<=0||duration>120||start<660||end>1140)return null;
    const kind=start===660?'Late arrival':end===1140?'Early departure':null;
    return kind?{...leave,start,end,duration,kind}:null;
  }
  // The 1:55 PM window is shared by afternoon arrivals and checkouts.
  // The preview accepts afternoon arrivals until the assigned 7 PM shift ends.
  const AFTERNOON_START=835,SHIFT_END=1140,FULL_DAY_START=1080;
  function evaluate(now=new Date(),record=null,leave=null,halfDayRequest=null){
    const p=parts(now),m=p.minutes,checkedIn=Boolean(record?.checkIn),completed=Boolean(record?.checkOut);
    const short=shortLeaveDetails(leave,p.date),late=short?.kind==='Late arrival',early=short?.kind==='Early departure';
    const standardCheckIn=m>=655&&m<=665,lateCheckIn=!!late&&m>=short.end-5&&m<=short.end+5;
    const afternoonCheckIn=m>=AFTERNOON_START&&m<=SHIFT_END;
    const checkInOpen=standardCheckIn||lateCheckIn||afternoonCheckIn,checkoutOpen=m>=AFTERNOON_START,fullDay=m>=FULL_DAY_START;
    const afternoonRecorded=checkedIn&&record?.checkInKind==='Afternoon';
    const approvedEarly=!!early&&m>=short.start&&m<SHIFT_END;
    const usedLate=Boolean(record?.shortLeaveId&&record?.shortLeaveKind==='Late arrival');
    const shortCheckout=!afternoonRecorded&&(approvedEarly||(usedLate&&fullDay));
    // Afternoon arrivals remain half-day even when they leave at/after 6 PM.
    const statusForCheckout=afternoonRecorded?'Half day':shortCheckout?'Present – Short Leave':fullDay?'Full day':'Half day';
    const event=completed?'Attendance completed':checkedIn?'Checkout':'Check-in';
    const halfDayApprovalRequired=checkedIn&&!completed&&statusForCheckout==='Half day';
    const halfDayRequestMatches=Boolean(halfDayRequest&&halfDayRequest.date===p.date&&halfDayRequest.checkInReference===(record?.checkInAt||record?.checkIn));
    const halfDayApproved=halfDayRequestMatches&&halfDayRequest.status==='Approved';
    const halfDayApprovalStatus=halfDayRequestMatches?halfDayRequest.status:'Not requested';
    const canScan=!completed&&(checkedIn?checkoutOpen&&(!halfDayApprovalRequired||halfDayApproved):checkInOpen);
    // The same untyped live code can be displayed on a laptop that has no scanning history.
    // Only the scanning device's current attendance record determines the actual event.
    const canDisplay=!completed&&(checkedIn?checkoutOpen:checkInOpen||checkoutOpen);
    const displayEvent=canDisplay?'Attendance':null;
    const morningWindow=late?(label(short.end-5)+' – '+label(short.end+5)+' (approved short leave)'):'10:55 AM – 11:05 AM';
    const checkInWindow=morningWindow+' · afternoon 1:55 PM – 7:00 PM';
    let message;
    if(completed)message='Attendance is completed for today. No further scans are needed.';
    else if(checkedIn&&!checkoutOpen)message='Check-in recorded. Checkout opens automatically at 1:55 PM.';
    else if(checkedIn&&checkoutOpen&&halfDayApprovalRequired&&!halfDayApproved)message=halfDayApprovalStatus==='Pending'?'Half-day checkout is awaiting manager approval. Scanning will unlock when approved.':halfDayApprovalStatus==='Rejected'?(afternoonRecorded?'Your manager rejected the half-day checkout request. Submit another request if necessary.':'Your manager rejected the half-day checkout request. Request approval again or wait until eligible for full-day checkout.'):'Manager approval is required before half-day checkout. Request approval to unlock the scanner.';
    else if(checkedIn&&checkoutOpen)message='Checkout is available. Your attendance will be marked '+(statusForCheckout==='Full day'?'Full Day':statusForCheckout==='Half day'?'Half Day':'Present – Short Leave')+'.';
    else if(afternoonCheckIn)message='Afternoon check-in is open. Scan the live barcode to record your check-in; your half-day checkout requires manager approval.';
    else if(checkInOpen)message=lateCheckIn&&!standardCheckIn?'Approved short leave: adjusted check-in is open.':'Check-in is open. Scan the live barcode to record your attendance.';
    else if(m<655)message='Check-in opens at 10:55 AM.';
    else if(late&&m<short.end-5)message='Approved short leave: check-in opens at '+label(short.end-5)+'.';
    else if(m>SHIFT_END)message='The shift has ended and no check-in is saved on this device. Checkout is available on the device where you checked in.';
    else message='Morning check-in has closed. Afternoon check-in and checkout open at 1:55 PM.';
    const shortText=short?(short.kind+': '+label(short.start)+' – '+label(short.end)):null;
    const timeRule=completed?'Completed':checkedIn?(afternoonRecorded?'Afternoon check-in · Half Day on checkout':'Checkout from 1:55 PM · Full Day from 6:00 PM'):checkInWindow;
    return {...p,event,displayEvent,canScan,canDisplay,checkedIn,completed,fullDay,message,short,shortText,checkInWindow,
      lateCheckIn:lateCheckIn&&!standardCheckIn,afternoonCheckIn,afternoonRecorded,approvedEarly,statusForCheckout,timeRule,halfDayApprovalRequired,halfDayApproved,halfDayApprovalStatus,halfDayApprovalId:halfDayApproved?halfDayRequest.id:null};
  }
  function validateScan(result,now,record,mode,leave=null,halfDayRequest=null){
    const policy=evaluate(now,record,leave,halfDayRequest);
    if(policy.completed)return {error:'Checkout already recorded. No duplicate entry was created.'};
    if(!policy.canScan)return {error:policy.message};
    const expectedMode=record?.checkIn?record.workMode||mode:mode;
    if(result.mode!==expectedMode)return {error:'Use the same work mode on your laptop and scanning device.'};
    const neutral=result.event==='Attendance',checkIn=result.event==='Check-in';
    const checkoutToken=['Half-day checkout','Full-day checkout','Short-leave checkout'].includes(result.event);
    // Older event-specific codes are accepted only for their original event; refresh both devices for a neutral code.
    if(!neutral&&(policy.checkedIn?!checkoutToken:!checkIn))return {error:'This code is for a different attendance event. Refresh the barcode on your laptop and scan again.'};
    // Prevent accidental checkout from re-scanning the exact barcode that was used to check in.
    if(policy.checkedIn&&record?.checkInToken&&record.checkInToken===result.value)return {error:'Check-in already recorded with this barcode. Wait for the next live code or refresh the code before checking out.'};
    const usedShort=!policy.checkedIn&&policy.lateCheckIn||policy.checkedIn&&policy.approvedEarly&&!policy.afternoonRecorded;
    const checkInKind=policy.checkedIn?record?.checkInKind:policy.afternoonCheckIn?'Afternoon':policy.lateCheckIn?'Short leave':'Morning';
    return {event:policy.checkedIn?'Checkout':'Check-in',status:policy.checkedIn?policy.statusForCheckout:'Checked in',mode:expectedMode,checkInKind,halfDayApprovalId:policy.checkedIn&&policy.halfDayApprovalRequired?policy.halfDayApprovalId:null,
      shortLeaveId:usedShort?policy.short.id:record?.shortLeaveId,shortLeaveKind:usedShort?policy.short.kind:record?.shortLeaveKind};
  }
  return {zone,parts,minutes,label,shortLeaveDetails,evaluate,validateScan};
})();

export { AttendancePolicy };
