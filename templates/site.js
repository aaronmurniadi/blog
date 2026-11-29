/* Beago Cirius interface script.
 *
 * Four jobs, all optional: the site reads without this file.
 *   1. Mark the current section in the rail.
 *   2. Tick the status bar clock.
 *   3. Build the filter console on date-index pages and filter the rows.
 *   4. Turn the h2 groups of a parent page into a tab bar (body.tabs).
 *   5. Bind the font and theme selectors (key bar and the Settings page).
 *   6. Keyboard: 0-9 sections, / filter, arrows move focus, Esc clear.
 *
 * Loaded with <script defer>, so the DOM is ready when it runs.
 */
(function () {
  "use strict";

  var ROW_LISTS = "main ul:has(> li > time)";
  var RAIL_LINKS = ".rail-nav a";

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function list(items) {
    return Array.prototype.slice.call(items);
  }

  /* 1. Current section ------------------------------------------------ */

  function matchesPath(path, target) {
    if (!target) {
      return false;
    }
    return path === target || (target !== "/" && path.indexOf(target) === 0);
  }

  function markCurrentSection() {
    var path = location.pathname;
    list(document.querySelectorAll(RAIL_LINKS)).forEach(function (link) {
      var targets = [link.getAttribute("href")];
      var also = link.getAttribute("data-also");
      if (also) {
        targets = targets.concat(also.split(/\s+/));
      }
      var hit = targets.some(function (target) {
        return matchesPath(path, target);
      });
      if (hit) {
        link.setAttribute("aria-current", "page");
      }
    });
  }

  /* 2. Clock ---------------------------------------------------------- */

  function startClock() {
    var clock = document.getElementById("clock");
    if (!clock) {
      return;
    }
    function tick() {
      var now = new Date();
      clock.textContent =
        pad2(now.getHours()) +
        ":" +
        pad2(now.getMinutes()) +
        ":" +
        pad2(now.getSeconds());
    }
    tick();
    setInterval(tick, 1000);
  }

  /* 3. Filter console ------------------------------------------------- */

  var filter = null; /* { input, readout, clear, empty, emptyQuery, lists } */
  var tabs = null; /* { bar, panels, items, activate, refresh } */

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text) {
      node.textContent = text;
    }
    return node;
  }

  function buildConsole(lists) {
    var bar = element("div", "console");

    var label = element("label", "console-label", "Find");
    label.setAttribute("for", "q");

    var field = element("div", "console-field");
    var icon = element("span", "ico");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><circle cx="9" cy="9" r="5.5"/><path d="m13.5 13.5 3.5 3.5"/></svg>';

    var input = document.createElement("input");
    input.id = "q";
    input.type = "search";
    input.setAttribute("inputmode", "search");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("placeholder", "Date or title");

    field.appendChild(icon);
    field.appendChild(input);

    var readout = element("span", "readout tabular");
    readout.id = "matchOut";
    readout.setAttribute("aria-live", "polite");

    var clear = element("button", "btn btn-sm", "Clear");
    clear.type = "button";
    clear.hidden = true;

    bar.appendChild(label);
    bar.appendChild(field);
    bar.appendChild(readout);
    bar.appendChild(clear);

    var empty = element("div", "empty");
    empty.hidden = true;

    var code = element("span", "empty-code", "No match");
    var heading = element("h2", null, "Nothing on this shelf");

    var copy = element("p");
    copy.appendChild(document.createTextNode("No entry matches "));
    var query = element("span", "empty-q");
    copy.appendChild(query);
    copy.appendChild(
      document.createTextNode(". Try a year like 2026, or a word from a title.")
    );

    var clearAll = element("button", "btn", "Clear search");
    clearAll.type = "button";

    empty.appendChild(code);
    empty.appendChild(heading);
    empty.appendChild(copy);
    empty.appendChild(clearAll);

    /* With tabs, the console sits under the tab bar and above the panels; the
       empty state goes after the panels. Without tabs it wraps the list. */
    if (tabs) {
      tabs.panels.parentNode.insertBefore(bar, tabs.panels);
      tabs.panels.parentNode.insertBefore(empty, tabs.panels.nextSibling);
    } else {
      var first = lists[0];
      first.parentNode.insertBefore(bar, first);
      var last = lists[lists.length - 1];
      last.parentNode.insertBefore(empty, last.nextSibling);
    }

    function clearQuery() {
      input.value = "";
      applyFilter();
      input.focus();
    }

    input.addEventListener("input", applyFilter);
    clear.addEventListener("click", clearQuery);
    clearAll.addEventListener("click", clearQuery);
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") {
        return;
      }
      e.preventDefault();
      var rows = visibleRowLinks();
      if (rows.length) {
        rows[0].focus();
      }
    });

    filter = {
      input: input,
      readout: readout,
      clear: clear,
      empty: empty,
      emptyQuery: query,
      lists: lists
    };

    applyFilter();
  }

  function rowsOf(lists) {
    var rows = [];
    lists.forEach(function (ul) {
      list(ul.children).forEach(function (li) {
        if (li.tagName === "LI") {
          rows.push(li);
        }
      });
    });
    return rows;
  }

  function applyFilter() {
    if (!filter) {
      return;
    }
    var query = filter.input.value.trim().toLowerCase();
    var terms = query ? query.split(/\s+/) : [];
    var rows = rowsOf(filter.lists);
    var shown = 0;

    rows.forEach(function (row) {
      var haystack = row.textContent.toLowerCase();
      var hit = terms.every(function (term) {
        return haystack.indexOf(term) !== -1;
      });
      row.hidden = !hit;
      if (hit) {
        shown += 1;
      }
    });

    filter.lists.forEach(function (ul) {
      ul.hidden = shown === 0;
    });

    filter.readout.textContent = pad2(shown) + " / " + pad2(rows.length);
    filter.clear.hidden = query.length === 0;
    filter.empty.hidden = shown !== 0 || rows.length === 0;
    filter.emptyQuery.textContent = "“" + filter.input.value.trim() + "”";

    if (tabs) {
      tabs.refresh();
    }
  }

  function visibleRowLinks() {
    var selector = tabs
      ? 'main [role="tabpanel"]:not([hidden]) ul > li:not([hidden]) > a'
      : ROW_LISTS + " > li:not([hidden]) > a";
    return list(document.querySelectorAll(selector));
  }

  function startFilter() {
    /* A dated list is the signal that this page is an index worth filtering. */
    if (!document.querySelector(ROW_LISTS)) {
      return;
    }
    var selector = tabs ? "main [role=\"tabpanel\"] ul" : ROW_LISTS;
    buildConsole(list(document.querySelectorAll(selector)));
  }

  /* 4. Tabs ----------------------------------------------------------- */

  /* A parent page opts in with BODY_CLASS='tabs'. Its h2 groups then become a
     tab bar at the top of the pane instead of stacked headings. Article bodies
     never opt in, so their own h2 sections stay as headings. Without JS the
     page reads as plain h2 sections and nothing is lost. */

  function slugify(text) {
    return (
      String(text)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "section"
    );
  }

  function buildTabs() {
    if (!document.body.classList.contains("tabs")) {
      return;
    }
    var main = document.querySelector("main");
    if (!main) {
      return;
    }

    var groups = [];
    var started = false;
    list(main.children).forEach(function (node) {
      if (node.tagName === "H2") {
        groups.push({ heading: node, nodes: [] });
        started = true;
        return;
      }
      if (started) {
        groups[groups.length - 1].nodes.push(node);
      }
    });

    if (groups.length < 2) {
      return;
    }

    var bar = element("div", "tabbar");
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", "Sections");

    var panels = element("div", "tabpanels");
    var items = [];
    var used = {};

    groups.forEach(function (group, index) {
      var label = group.heading.textContent.trim();
      var id = group.heading.id || slugify(label);
      while (used[id]) {
        id = id + "-" + (index + 1);
        break;
      }
      used[id] = true;
      group.heading.id = id;

      var tab = element("button", "tab", label);
      tab.type = "button";
      tab.id = "tab-" + id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "panel-" + id);
      tab.setAttribute("aria-selected", index === 0 ? "true" : "false");
      tab.tabIndex = index === 0 ? 0 : -1;

      var panel = element("section", "tabpanel");
      panel.id = "panel-" + id;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      panel.tabIndex = -1;
      panel.hidden = index !== 0;

      /* The heading stays in the DOM: it keeps the document outline and the
         #anchor working, but the tab now carries the label. */
      group.heading.classList.add("sr-only");
      panel.appendChild(group.heading);
      group.nodes.forEach(function (node) {
        panel.appendChild(node);
      });

      bar.appendChild(tab);
      panels.appendChild(panel);
      items.push({ tab: tab, panel: panel, heading: id });
    });

    /* Every node from the first h2 down was moved into a panel, so whatever is
       left in the pane is the intro. Appending puts the bar right under it. */
    main.appendChild(bar);
    main.appendChild(panels);

    function activate(index, focus) {
      items.forEach(function (item, i) {
        var on = i === index;
        item.tab.setAttribute("aria-selected", on ? "true" : "false");
        item.tab.tabIndex = on ? 0 : -1;
        item.panel.hidden = !on;
      });
      if (focus) {
        items[index].tab.focus();
      }
    }

    function activeIndex() {
      var found = 0;
      items.forEach(function (item, i) {
        if (item.tab.getAttribute("aria-selected") === "true") {
          found = i;
        }
      });
      return found;
    }

    /* Keep the bar honest while a filter is active: a tab with no visible row
       is hidden, and the first tab with results takes over. */
    function refresh() {
      var firstWithRows = -1;
      items.forEach(function (item, i) {
        var rows = item.panel.querySelectorAll("li");
        var visible = 0;
        Array.prototype.forEach.call(rows, function (row) {
          if (!row.hidden) {
            visible += 1;
          }
        });
        item.tab.hidden = visible === 0 && rows.length > 0;
        if (item.tab.hidden === false && firstWithRows === -1) {
          firstWithRows = i;
        }
      });

      var current = activeIndex();
      if (items[current].tab.hidden && firstWithRows !== -1) {
        activate(firstWithRows, false);
      }
      panels.hidden = firstWithRows === -1;
    }

    bar.addEventListener("click", function (e) {
      var tab = e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab) {
        return;
      }
      var index = 0;
      items.forEach(function (item, i) {
        if (item.tab === tab) {
          index = i;
        }
      });
      activate(index, false);
    });

    bar.addEventListener("keydown", function (e) {
      var current = activeIndex();
      if (e.key === "ArrowRight") {
        e.preventDefault();
        activate((current + 1) % items.length, true);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        activate((current - 1 + items.length) % items.length, true);
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        activate(0, true);
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        activate(items.length - 1, true);
      }
    });

    /* Deep link: #unpublished-articles opens the tab that owns the heading. */
    var hash = location.hash.replace("#", "");
    if (hash) {
      items.forEach(function (item, i) {
        if (item.heading === hash) {
          activate(i, false);
        }
      });
    }

    tabs = {
      bar: bar,
      panels: panels,
      items: items,
      activate: activate,
      refresh: refresh
    };
  }

  /* 5. Switchers ------------------------------------------------------ */

  /* One list of vendored families. A stored value outside it is a retired
     option, so it falls back to default instead of leaving a dead face set. */
  var FONTS = ["default", "inter", "ibmplexsans", "roboto", "opensans", "lato", "sourcesans3", "notosans", "worksans", "publicsans", "firasans", "manrope", "dmsans", "jakarta", "geist", "figtree", "instrumentsans", "atkinson"];

  var THEMES = ["light", "dark"];

  /* Reading size presets. "normal" is the absence of the attribute, so the CSS
     only has to describe the two ends. */
  var SIZES = ["small", "normal", "big"];

  var STORAGE_FONT = "site-font";
  var STORAGE_THEME = "site-theme";
  var STORAGE_SIZE = "site-size";
  var STORAGE_GUIDE = "site-keyboard-guide-v1";

  function readStore(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      if (value === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      /* Private mode or a blocked store: the change still applies for this
         page view, it just does not persist. */
    }
  }

  function applyFont(value) {
    var root = document.documentElement;
    if (value === "default") {
      root.removeAttribute("data-font");
      return;
    }
    root.setAttribute("data-font", value);
  }

  function applyTheme(value) {
    var root = document.documentElement;
    root.setAttribute("data-theme", value);
    root.style.colorScheme = value === "dark" ? "dark" : "light";
  }

  function applySize(value) {
    var root = document.documentElement;
    if (value === "normal") {
      root.removeAttribute("data-size");
      return;
    }
    root.setAttribute("data-size", value);
  }

  function currentSize() {
    var stored = readStore(STORAGE_SIZE);
    if (stored && SIZES.indexOf(stored) !== -1) {
      return stored;
    }
    return "normal";
  }

  function currentFont() {
    var stored = readStore(STORAGE_FONT);
    if (stored && FONTS.indexOf(stored) !== -1) {
      return stored;
    }
    return "default";
  }

  function currentTheme() {
    var stored = readStore(STORAGE_THEME);
    if (stored && THEMES.indexOf(stored) !== -1) {
      return stored;
    }
    return "light";
  }

  /* The option list lives in one place per page: the key bar select that
     build.sh injects. Any other select with the same data-setting borrows it,
     so /settings/ cannot drift from the key bar. */
  function shareOptions(selects) {
    var source = null;
    selects.forEach(function (select) {
      if (!source && select.options.length > 1) {
        source = select;
      }
    });
    if (!source) {
      return;
    }
    selects.forEach(function (select) {
      if (select === source) {
        return;
      }
      while (select.firstChild) {
        select.removeChild(select.firstChild);
      }
      Array.prototype.forEach.call(source.options, function (option) {
        var copy = document.createElement("option");
        copy.value = option.value;
        copy.textContent = option.textContent;
        select.appendChild(copy);
      });
    });
  }

  function bindSwitchers() {
    /* Every selector carrying a data-setting value is bound, so the key bar
       and the Settings page stay in sync without duplicating this code. */
    var fontSelects = list(document.querySelectorAll('[data-setting="font"]'));
    var themeSelects = list(document.querySelectorAll('[data-setting="theme"]'));
    var sizeSelects = list(document.querySelectorAll('[data-setting="size"]'));

    shareOptions(fontSelects);
    shareOptions(themeSelects);
    shareOptions(sizeSelects);

    function syncFonts(value) {
      fontSelects.forEach(function (select) {
        select.value = value;
      });
    }

    function syncThemes(value) {
      themeSelects.forEach(function (select) {
        select.value = value;
      });
    }

    function syncSizes(value) {
      sizeSelects.forEach(function (select) {
        select.value = value;
      });
    }

    if (fontSelects.length) {
      /* Drop a retired stored value before the first paint of the control. */
      if (readStore(STORAGE_FONT) && currentFont() === "default") {
        writeStore(STORAGE_FONT, null);
        applyFont("default");
      }
      syncFonts(currentFont());
      fontSelects.forEach(function (select) {
        select.addEventListener("change", function () {
          var value = FONTS.indexOf(select.value) === -1 ? "default" : select.value;
          applyFont(value);
          writeStore(STORAGE_FONT, value === "default" ? null : value);
          syncFonts(value);
        });
      });
    }

    if (sizeSelects.length) {
      if (readStore(STORAGE_SIZE) && currentSize() === "normal") {
        writeStore(STORAGE_SIZE, null);
        applySize("normal");
      }
      syncSizes(currentSize());
      sizeSelects.forEach(function (select) {
        select.addEventListener("change", function () {
          var value = SIZES.indexOf(select.value) === -1 ? "normal" : select.value;
          applySize(value);
          writeStore(STORAGE_SIZE, value === "normal" ? null : value);
          syncSizes(value);
        });
      });
    }

    if (themeSelects.length) {
      syncThemes(currentTheme());
      themeSelects.forEach(function (select) {
        select.addEventListener("change", function () {
          var value = THEMES.indexOf(select.value) === -1 ? "light" : select.value;
          applyTheme(value);
          writeStore(STORAGE_THEME, value);
          syncThemes(value);
        });
      });
    }

    list(document.querySelectorAll("[data-reset-settings]")).forEach(function (button) {
      button.addEventListener("click", function () {
        writeStore(STORAGE_FONT, null);
        writeStore(STORAGE_THEME, null);
        writeStore(STORAGE_SIZE, null);
        applyFont("default");
        applyTheme("light");
        applySize("normal");
        syncFonts("default");
        syncThemes("light");
        syncSizes("normal");
        button.blur();
      });
    });
  }

  /* 6. Keyboard ------------------------------------------------------- */

  function railLinks() {
    return list(document.querySelectorAll(RAIL_LINKS));
  }

  function isField(node) {
    return (
      node instanceof HTMLElement &&
      (node.tagName === "INPUT" ||
        node.tagName === "TEXTAREA" ||
        node.tagName === "SELECT" ||
        node.isContentEditable)
    );
  }

  /* Arrow navigation moves focus to the nearest link or button in the pressed
     direction, so it works on the rail, dated rows, card grids, launch rows,
     and any page with a set of controls. Fields keep their native arrow keys. */
  var ARROW_KEYS = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right"
  };

  var NAV_SELECTOR =
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function navTargets() {
    return list(document.querySelectorAll(NAV_SELECTOR)).filter(function (node) {
      if (
        node.tagName === "INPUT" ||
        node.tagName === "TEXTAREA" ||
        node.tagName === "SELECT"
      ) {
        return false;
      }
      if (node.getAttribute("aria-hidden") === "true" || node.closest("[hidden]")) {
        return false;
      }
      var rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  function axisGap(from, to, dir) {
    if (dir === "right") {
      return to.left - from.right;
    }
    if (dir === "left") {
      return from.left - to.right;
    }
    if (dir === "down") {
      return to.top - from.bottom;
    }
    return from.top - to.bottom;
  }

  function crossGap(from, to, dir) {
    if (dir === "left" || dir === "right") {
      return Math.max(0, Math.max(from.top, to.top) - Math.min(from.bottom, to.bottom));
    }
    return Math.max(0, Math.max(from.left, to.left) - Math.min(from.right, to.right));
  }

  function arrowTarget(active, dir) {
    if (
      !active ||
      active === document.body ||
      active === document.documentElement ||
      active.getBoundingClientRect().width === 0
    ) {
      var items = visibleRowLinks();
      if (!items.length) {
        items = list(document.querySelectorAll("main ul.cards a, main .launch a"));
      }
      if (!items.length) {
        items = railLinks();
      }
      if (!items.length) {
        return null;
      }
      if (dir === "down" || dir === "right") {
        return items[0];
      }
      return items[items.length - 1];
    }

    var from = active.getBoundingClientRect();
    var best = null;
    var bestScore = Infinity;
    navTargets().forEach(function (node) {
      if (node === active || node.contains(active)) {
        return;
      }
      var rect = node.getBoundingClientRect();
      var gap = axisGap(from, rect, dir);
      if (gap < -1) {
        return;
      }
      var score = Math.max(gap, 0) + crossGap(from, rect, dir) * 2;
      if (score < bestScore) {
        bestScore = score;
        best = node;
      }
    });
    return best;
  }

  function startKeyboard() {
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.defaultPrevented) {
        return;
      }
      if (document.querySelector("dialog[open]")) {
        return;
      }
      var active = document.activeElement;
      var inField = isField(active);

      if (e.key === "Escape") {
        if (filter && filter.input.value) {
          e.preventDefault();
          filter.input.value = "";
          applyFilter();
          filter.input.focus();
          return;
        }
        if (inField) {
          active.blur();
        }
        return;
      }

      if (inField) {
        return;
      }

      if (e.key === "/") {
        if (filter) {
          e.preventDefault();
          filter.input.focus();
          filter.input.select();
        }
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        /* data-key owns the shortcut, so the rail can list Settings as 00
           in the last row without stealing a position from 01-09. */
        var target = document.querySelector('[data-key="' + e.key + '"]');
        if (target) {
          e.preventDefault();
          location.assign(target.href);
        }
        return;
      }

      if (ARROW_KEYS[e.key]) {
        var target = arrowTarget(active, ARROW_KEYS[e.key]);
        if (target) {
          e.preventDefault();
          target.focus({ preventScroll: false });
        }
      }
    });
  }

  /* 7. First-visit keyboard guide ------------------------------------- */

  /* Built here, never in the page source: crawlers and no-JS readers get the
     plain document with no overlay and no hidden copy. localStorage limits it
     to one appearance per device; closing stores the flag. */
  function startKeyboardGuide() {
    /* The key bar hides every keyboard hint on the mobile layout, so the guide
       has nothing to explain there. Same 900px breakpoint as the CSS. */
    if (
      readStore(STORAGE_GUIDE) ||
      typeof HTMLDialogElement === "undefined" ||
      window.matchMedia("(max-width: 900px)").matches
    ) {
      return;
    }

    var dlg = element("dialog", "kbd-guide");
    dlg.setAttribute("aria-labelledby", "kbd-guide-title");

    var head = element("div", "kbd-guide-head");
    head.appendChild(element("span", "kbd-guide-label", "Keyboard"));
    var headClose = element("button", "kbd-guide-close", "Close");
    headClose.type = "button";
    head.appendChild(headClose);

    var body = element("div", "kbd-guide-body");
    var title = element("h2", null, "This site works without a mouse");
    title.id = "kbd-guide-title";
    var lede = element(
      "p",
      null,
      "Every section, list, and control also works from the keyboard. Clicking and tapping still work as before."
    );

    var keys = element("ul", "kbd-guide-list");
    [
      ["0\u20139", "Jump to a section"],
      ["/", "Find a title in a list"],
      ["\u2190\u2191\u2193\u2192", "Move between links and cards"],
      ["Tab", "Move between controls"],
      ["Esc", "Clear the find box"]
    ].forEach(function (row) {
      var item = element("li");
      item.appendChild(element("kbd", null, row[0]));
      item.appendChild(element("span", "what", row[1]));
      keys.appendChild(item);
    });

    var foot = element("div", "kbd-guide-foot");
    foot.appendChild(element("span", null, "Shown once"));
    var start = element("button", "kbd-guide-close", "Start browsing");
    start.type = "button";
    foot.appendChild(start);

    body.appendChild(title);
    body.appendChild(lede);
    body.appendChild(keys);
    body.appendChild(foot);
    dlg.appendChild(head);
    dlg.appendChild(body);

    function dismiss() {
      if (dlg.open) {
        dlg.close();
      }
    }

    headClose.addEventListener("click", dismiss);
    start.addEventListener("click", dismiss);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) {
        dismiss();
      }
    });
    dlg.addEventListener("close", function () {
      writeStore(STORAGE_GUIDE, "1");
      dlg.remove();
    });

    document.body.appendChild(dlg);
    dlg.showModal();
    start.focus();
  }

  /* Boot -------------------------------------------------------------- */

  markCurrentSection();
  startClock();
  buildTabs();
  bindSwitchers();
  startFilter();
  startKeyboard();
  startKeyboardGuide();
})();
