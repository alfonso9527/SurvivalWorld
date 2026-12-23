// 日曆以存檔建立時刻為起點。病症依現實時限，樓層倒數依遊玩進度，各自結算。
export const realHourMs=3600000;
export const gameDayMs=realHourMs;
export const gameHourMs=gameDayMs/24;
export const gameMinuteMs=gameHourMs/60;

// 試演與測試可先建立場景，實際載入時才啟動一次。
export function startCalendar(s,now=Date.now()) {
  s.calendarStart??=now;
}

export function calendarAt(s,now=Date.now()) {
  const elapsed=Math.max(0,now-(s.calendarStart??now));
  const day=Math.floor(elapsed/gameDayMs)+1;
  const minutes=Math.floor(elapsed%gameDayMs/gameMinuteMs);
  return {day,hour:Math.floor(minutes/60),minute:minutes%60};
}

export function calendarLabel(s,now=Date.now()) {
  const {day,hour,minute}=calendarAt(s,now);
  return '第 '+day+' 天 '+String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
}
