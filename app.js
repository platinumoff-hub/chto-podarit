(() => {
  const $ = (id) => document.getElementById(id);
  const PAGE = 6;
  const FAV_KEY = "podarki-otlozhennye";

  const WHO = [["w", "Жене"], ["h", "Мужу"], ["m", "Маме"], ["p", "Папе"], ["b", "Бабушке"], ["d", "Дедушке"],
    ["c", "Ребёнку"], ["s", "Подруге"], ["f", "Другу"], ["k", "Коллеге"], ["n", "Начальнику"]];
  const AGE = [["1", "1–3"], ["2", "4–7"], ["3", "8–12"], ["4", "13–17"]];
  const BUDGET = [["1000", "1 000 ₽"], ["3000", "3 000 ₽"], ["5000", "5 000 ₽"], ["10000", "10 000 ₽"], ["30000", "30 000 ₽"], ["own", "Своя"]];
  const GROUPS = { F: "wmbs", M: "hpdf", A: "wmbshpdfkn", W: "kn" };

  /* слова, по которым узнаём увлечение */
  const HOBBIES = {
    "дача": /дач|огород|(^|\s)сад|цвет|рассад|растен/,
    "чай": /(^|\s)ча[йеяю]/,
    "кофе": /кофе/,
    "кухня": /готов|кухн|кулинар|выпеч|печь|пирог/,
    "книги": /книг|чита|чтени|литератур/,
    "путешествия": /путешеств|поездк|(^|\s)мор[еяю]|туриз/,
    "поход": /поход|(^|\s)гор[ыаеуя]|лес|природ|кемпинг|палатк/,
    "спорт": /спорт|фитнес|(^|\s)бег|йог|плава|футбол|хоккей|трениров|зал(\s|$)/,
    "велосипед": /велосипед|(^|\s)вел[оы]/,
    "рыбалка": /рыб[аоу]/,
    "инструменты": /инструмент|ремонт|мастер|стройк|чинит/,
    "авто": /машин|авто|водит|за рул/,
    "музыка": /музык|гитар|поет|пени|песн/,
    "техника": /техник|гаджет|электрон|компьютер|телефон/,
    "фото": /фото|снима/,
    "рисование": /рису|рисов|живопис|художе/,
    "рукоделие": /вяз|вышив|шить|шить[её]|рукодел|лепк|своими руками/,
    "игры": /игр|пазл|шахмат|конструктор/,
    "животные": /живот|(^|\s)кот|кош|собак|пес(\s|$)|питом/,
    "красота": /красот|космет|уход|макияж|маникюр|парфюм|духи/,
    "украшения": /украшен|ювелир|серьг|бижутер/,
    "одежда": /одежд|(^|\s)мод[ауы]|стил/,
    "дом": /(^|\s)дом(\s|а|у|$)|уют|интерьер/,
    "здоровье": /здоров|спин|давлен|массаж|суставы/,
    "наука": /наук|космос|опыт|эксперимент|звезд/,
  };

  function chips(box, name, options, checked) {
    $(box).innerHTML = options.map(([value, label]) =>
      `<label><input type="radio" name="${name}" value="${value}"${value === checked ? " checked" : ""}><span>${label}</span></label>`).join("");
  }
  chips("who", "who", WHO, "m");
  chips("age", "age", AGE, "2");
  chips("budget", "budget", BUDGET, "5000");

  const form = $("form");
  const picked = (name) => form.querySelector(`input[name="${name}"]:checked`).value;

  form.addEventListener("change", () => {
    $("ageBox").hidden = picked("who") !== "c";
    $("ownBox").hidden = picked("budget") !== "own";
  });

  /* «любит дачу, косметику не дарить» → хочет: дача, не хочет: красота */
  function hobbies(text) {
    const like = new Set(), skip = new Set();
    text.toLowerCase().replace(/ё/g, "е").split(/[,.;!?\n]|\sно\s|\sа\s/).forEach((part) => {
      const no = /(^|\s)(не|без|кроме)(\s|$)/.test(part);
      for (const [tag, re] of Object.entries(HOBBIES)) if (re.test(part)) (no ? skip : like).add(tag);
    });
    skip.forEach((t) => like.delete(t));
    return { like, skip };
  }

  function fits(gift, who) {
    if (who.kind === "c") return gift.who.includes(who.age); // цифры в поле «кому» – это возраст
    const letters = gift.who.replace("WORK", "W").replace(/[\d,]/g, "");
    return [...letters].some((ch) => ch === who.kind || (GROUPS[ch] || "").includes(who.kind));
  }

  let queue = [], shown = 0;

  function search() {
    const who = { kind: picked("who"), age: picked("who") === "c" ? picked("age") : "" };
    const budget = picked("budget") === "own" ? Number($("own").value) || 5000 : Number(picked("budget"));
    const { like, skip } = hobbies($("hobby").value);
    queue = GIFTS
      .filter((g) => g.price <= budget && fits(g, who) && !g.tags.some((t) => skip.has(t)))
      .map((g) => {
        const match = g.tags.filter((t) => like.has(t));
        // сначала увлечения, потом подарки ближе к бюджету, плюс немного случайности
        return { g, match, score: (match.length ? 100 + match.length * 10 : 0) + (g.price / budget) * 30 + Math.random() * 30 };
      })
      .sort((a, b) => b.score - a.score);

    const matched = queue.filter((x) => x.match.length).length;
    $("note").textContent = !queue.length ? "В эту сумму идей не нашлось. Попробуйте бюджет побольше."
      : !$("hobby").value.trim() ? `Идей в вашем бюджете: ${queue.length}.`
      : matched ? `Сначала идеи по увлечениям: ${[...like].join(", ")}.`
      : like.size ? "Под эти увлечения в вашем бюджете ничего нет, поэтому вот общие идеи."
      : "Увлечение я не распознал, поэтому вот общие идеи. Попробуйте написать проще: дача, кухня, рыбалка.";
    shown = 0;
    $("list").replaceChildren();
    showMore();
  }

  /* ---------- отложенные идеи ---------- */
  let favs = [];
  try {
    const saved = JSON.parse(localStorage.getItem(FAV_KEY));
    if (Array.isArray(saved)) favs = saved.filter((name) => GIFTS.some((g) => g.name === name));
  } catch { /* хранилище закрыто – помним до перезагрузки */ }

  const money = (n) => n.toLocaleString("ru-RU");
  const SHOPS = [
    ["Ozon", "https://www.ozon.ru/search/?text="],
    ["Wildberries", "https://www.wildberries.ru/catalog/0/search.aspx?search="],
    ["Яндекс Маркет", "https://market.yandex.ru/search?text="],
  ];

  function card({ g, match = [] }) {
    const li = document.createElement("li");
    li.className = "tag";
    const links = SHOPS.map(([shop, url]) =>
      `<a href="${url}${encodeURIComponent(g.name)}" target="_blank" rel="noopener noreferrer" aria-label="Искать «${g.name.replace(/"/g, "&quot;")}» в ${shop}">${shop}</a>`).join("");
    li.innerHTML = `<h3>${g.name}</h3><p class="price">около ${money(g.price)} ₽</p>
      <p class="why">${g.why}${match.length ? `. Увлечение: ${match.join(", ")}` : ""}.</p>
      <div class="shops">${links}</div><button type="button" class="heart"></button>`;
    const heart = li.querySelector(".heart");
    heart.dataset.name = g.name;
    heart.addEventListener("click", () => {
      favs = favs.includes(g.name) ? favs.filter((n) => n !== g.name) : [...favs, g.name];
      try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch {}
      renderFavs();
    });
    return li;
  }

  function hearts() {
    document.querySelectorAll(".heart").forEach((b) => {
      const on = favs.includes(b.dataset.name);
      b.setAttribute("aria-pressed", on);
      b.textContent = on ? "♥ Отложено" : "♡ Отложить";
    });
  }

  function renderFavs() {
    $("favList").replaceChildren(...favs.map((name) => card({ g: GIFTS.find((g) => g.name === name) })));
    $("favs").hidden = !favs.length;
    hearts();
  }

  function showMore() {
    $("list").append(...queue.slice(shown, shown + PAGE).map(card));
    shown += PAGE;
    $("more").hidden = shown >= queue.length;
    hearts();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    $("results").hidden = false;
    search();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("resultsTitle").focus({ preventScroll: true });
    $("results").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  });
  $("more").addEventListener("click", showMore);
  renderFavs();
})();
