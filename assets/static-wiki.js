(function () {
  var scriptEl = document.currentScript;
  var rootPrefix = (scriptEl && scriptEl.getAttribute('data-wiki-root')) || '.';
  if (rootPrefix.endsWith('/')) {
    rootPrefix = rootPrefix.slice(0, -1);
  }

  var form = document.getElementById('searchform');
  var input = document.getElementById('searchInput');
  if (!form || !input) return;

  var box = document.createElement('div');
  box.className = 'tayz-search-results';
  box.setAttribute('role', 'listbox');
  form.appendChild(box);

  var indexData = null;
  var loading = false;

  function loadIndex(cb) {
    if (indexData !== null) {
      cb(indexData);
      return;
    }
    if (loading) return;
    loading = true;
    fetch(rootPrefix + '/assets/search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        indexData = Array.isArray(data) ? data : [];
        loading = false;
        cb(indexData);
      })
      .catch(function () {
        indexData = [];
        loading = false;
        cb(indexData);
      });
  }

  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderResults(query) {
    var q = query.trim().toLowerCase();
    if (!q) {
      box.classList.remove('open');
      box.innerHTML = '';
      return;
    }
    loadIndex(function (items) {
      var scored = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var tLow = it.t.toLowerCase();
        var bLow = (it.b || '').toLowerCase();
        var score = 0;
        if (tLow === q) score = 100;
        else if (tLow.indexOf(q) === 0) score = 80;
        else if (tLow.indexOf(q) !== -1) score = 50;
        else if (bLow.indexOf(q) !== -1) score = 20;
        if (score > 0) {
          scored.push({ item: it, score: score });
        }
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      var top = scored.slice(0, 12);
      if (top.length === 0) {
        box.innerHTML = '<div class="tayz-search-empty">未找到匹配词条</div>';
      } else {
        box.innerHTML = top
          .map(function (entry) {
            var it = entry.item;
            var href = rootPrefix + '/' + it.u;
            return (
              '<a class="tayz-search-item" href="' + escapeHtml(href) + '">' +
              '<div class="tayz-search-title">' + escapeHtml(it.t) + '</div>' +
              (it.s ? '<div class="tayz-search-snippet">' + escapeHtml(it.s) + '</div>' : '') +
              '</a>'
            );
          })
          .join('');
      }
      box.classList.add('open');
    });
  }

  input.addEventListener('focus', function () {
    loadIndex(function () {
      if (input.value.trim()) renderResults(input.value);
    });
  });

  input.addEventListener('input', function () {
    renderResults(input.value);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    renderResults(input.value);
    var first = box.querySelector('a.tayz-search-item');
    if (first && input.value.trim()) {
      window.location.href = first.getAttribute('href');
    }
  });

  document.addEventListener('click', function (e) {
    if (!form.contains(e.target)) {
      box.classList.remove('open');
    }
  });
})();
