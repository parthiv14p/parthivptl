import gsap from 'gsap';
import { motionReduced } from './motion.js';

/**
 * RACE DAY: on Formula 1 race days a small car drives past behind him, and the planes stay on
 * the ground. Days are counted in Patan. To see it on any other day: /?show=race
 * The list is for 2027 (Las Vegas is a Saturday there, but already Sunday in India).
 * Add the next season's dates here.
 */
const RACES = [
  '2027-03-14', '2027-03-21', '2027-04-04', '2027-04-11', '2027-04-18', '2027-05-02', '2027-05-23', '2027-06-06',
  '2027-06-20', '2027-07-04', '2027-07-11', '2027-07-25', '2027-08-01', '2027-09-05', '2027-09-12', '2027-09-26',
  '2027-10-03', '2027-10-10', '2027-10-24', '2027-10-31', '2027-11-07', '2027-11-21', '2027-12-05', '2027-12-12',
];

const preview = new URLSearchParams(window.location.search).get('show') === 'race';
export const isRaceDay = () => preview || RACES.includes(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()));

// An invented car, not a real team's
const SIDE = `<svg viewBox="0 0 240 66" aria-hidden="true"><path fill="#ee3f3a" d="M4 6h26v7H18l4 22h-8L9 13H4z"/><path fill="#22348f" stroke="#fffdf6" stroke-width="1.6" d="M14 40C18 30 40 26 62 25C76 12 92 9 100 10L108 24C132 24 150 30 176 36L228 47V52H18C13 50 12 45 14 40Z"/><path fill="#fec504" d="M112 25C134 26 152 31 176 36L226 47H150C134 47 118 40 112 25Z"/><path fill="none" stroke="#0d0d0d" stroke-width="4" stroke-linecap="round" d="M100 11C116 11 128 16 134 27"/><circle cx="118" cy="20" r="7.500" fill="#fffdf6"/><path fill="#0d0d0d" d="M119 16h7l-1 6h-6z"/><path fill="#ee3f3a" d="M214 50h24v6h-28z"/><path fill="#0d0d0d" d="M60 53h112v5H60z"/><g fill="#0d0d0d" stroke="#fffdf6" stroke-width="1.6"><circle cx="42" cy="46" r="18.500"/><circle cx="194" cy="47" r="17"/></g><g fill="none" stroke="#fec504" stroke-width="2.600"><circle cx="42" cy="46" r="11.500"/><circle cx="194" cy="47" r="10.500"/></g></svg>`;

export function initRaceDay() {
  const hero = document.querySelector('#hero');
  if (!hero || motionReduced() || !isRaceDay()) return;
  const lane = document.createElement('div');
  lane.className = 'lane';
  lane.setAttribute('aria-hidden', 'true');
  lane.innerHTML = `<div class="lane-car">${SIDE}<i></i><i></i><i></i></div>`;
  hero.append(lane);
  const car = lane.firstElementChild;
  const drive = () => {
    if (document.hidden || window.scrollY > window.innerHeight * 0.4) return gsap.delayedCall(3, drive);
    return gsap
      .timeline({ onComplete: () => gsap.delayedCall(10, drive) })
      .fromTo(car, { x: () => -car.offsetWidth * 2.4 }, { x: () => window.innerWidth + car.offsetWidth * 1.6, duration: 1.8, ease: 'power1.inOut' }, 0)
      .fromTo(car.firstElementChild, { y: 0 }, { y: -1.5, duration: 0.06, repeat: 28, yoyo: true, ease: 'none' }, 0);
  };
  // Not before the glasses have landed and the day has rolled to the real time
  gsap.delayedCall(6.5, drive);
}
