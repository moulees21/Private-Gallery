/*
 * Birthday wishes, shared by the app (src/lib/birthday.ts) and the service worker (sw.js),
 * so the notification and the birthday screen always say the same thing.
 */
(function () {
  const wishes = [
    "Happy birthday! May this year surprise you in all the loveliest ways.",
    "Another year of you is something worth celebrating. Enjoy every minute.",
    "May your day be as warm as the memories you give to others.",
    "Wishing you slow mornings, loud laughter and cake that is far too good.",
    "You make ordinary days brighter. Today it is your turn to shine.",
    "May this year bring you brave beginnings and happy endings.",
    "Here's to new places, new stories and the same wonderful you.",
    "I hope today hugs you back as warmly as you hug the world.",
    "May your smile be the first photo of a beautiful year.",
    "Wishing you good health, a light heart and plenty of reasons to dance.",
    "The world got luckier the day you arrived. Happy birthday!",
    "May the little things delight you and the big things go your way.",
    "Blow out the candles slowly. Your wishes deserve the time.",
    "May this year be kind to you, because you are kind to so many.",
    "Here's to the dreams you are chasing. May one of them catch you first.",
    "Wishing you friends around you, calm within you and joy ahead of you.",
    "You have grown another year wiser and somehow even more fun.",
    "May every month of this year give you one moment worth framing.",
    "Today, please accept extra cake and absolutely no worries.",
    "May your path be bright and your heart stay gentle.",
    "Thank you for being part of so many happy memories. Here's to more.",
    "May luck find you early and stay all year.",
    "Wishing you the courage to try, and the delight of getting it right.",
    "I hope this birthday feels like your favourite song on repeat.",
    "May you always have somewhere to belong and someone to laugh with.",
    "A fresh year, a clean page. Fill it with things you love.",
    "May your worries shrink and your happiness keep growing.",
    "You are one of life's good surprises. Have a wonderful birthday.",
    "Wishing you golden afternoons and peaceful nights all year long.",
    "May this be the year you look back on and smile the widest.",
  ];

  /** Same person and year always give the same wish. The next year gives the next one. */
  function pick(userId, year) {
    let hash = 0;
    for (const char of String(userId)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return wishes[(hash + year) % wishes.length];
  }

  globalThis.pgBirthday = { wishes, pick };
})();
