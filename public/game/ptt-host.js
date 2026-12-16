/* Website host for the game: stands in for the claude.ai runtime. Signed-in players get "user" and "db",
   backed by this site's API (saves in their account, ranked results and the leaderboard). */
(function () {
  var inFrame = window.parent && window.parent !== window;
  var me = fetch("/api/me", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  var names = {};
  window.PTT_HOST = {
    name: "",
    signIn: function () { if (inFrame) window.parent.postMessage({ ptt: "signin" }, location.origin); else location.href = "/"; },
    account: function () { if (inFrame) window.parent.postMessage({ ptt: "account" }, location.origin); }
  };
  me.then(function (m) { if (m && m.signedIn) { window.PTT_HOST.name = m.name || ""; window.PTT_HOST.dev = !!m.dev; } });
  function json(url, opt) { return fetch(url, Object.assign({ credentials: "same-origin" }, opt || {})).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }); }
  function snap(v) { return { exists: v != null, data: function () { return v; }, metadata: { fromCache: false } }; }
  function doc(path) {
    var save = /\/save$/.test(path), ranked = /^ranked\//.test(path);
    return {
      id: path.split("/").pop(),
      get: function () {
        if (save) return json("/api/save").then(function (d) { return snap(d.save); });
        if (ranked) return json("/api/ranked?me=1").then(function (d) { return snap(d.me); });
        return Promise.resolve(snap(null));
      },
      set: function (v) {
        var url = save ? "/api/save" : ranked ? "/api/ranked" : null;
        if (!url) return Promise.resolve();
        return json(url, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
      }
    };
  }
  function collection(c) {
    var q = {
      doc: function (k) { return doc(c + "/" + k); },
      orderBy: function () { return q; }, limit: function () { return q; },
      onSnapshot: function (fn, err) {
        json("/api/ranked").then(function (d) {
          (d.list || []).forEach(function (x) { names[x.id] = { name: x.name }; });
          fn({ docs: (d.list || []).map(function (x) { return { id: x.id, data: function () { return x; } }; }) });
        }).catch(function (e) { if (err) err(e); });
        return function () {};
      }
    };
    return q;
  }
  var db = { doc: doc, collection: collection };
  /* Online lobbies: the same "room" the game uses on claude.ai, backed by this site's /api/room. Each tab is one
     player; it writes only its own presence and messages and polls the room about once a second. */
  function joinRoom(name, slow) {
    var peer = Array.from(crypto.getRandomValues(new Uint8Array(10)), function (b) { return (b % 36).toString(36); }).join("") + Date.now().toString(36).slice(-4);
    var mine = {}, others = [], since = {}, peersFns = [], topicFns = {}, stopped = false, lastKey = "", chain = Promise.resolve(), timer = null, beat = null, idleUntil = 0;
    function post(body) {
      body.r = name; body.p = peer;
      chain = chain.then(function () {
        return fetch("/api/room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: !!body.leave })
          .then(function (r) { if (!r.ok) throw Object.assign(new Error("room " + r.status), { code: r.status === 413 ? "too_large" : "unavailable" }); return r.json(); });
      });
      var c = chain; chain = chain.catch(function () {}); return c;
    }
    function list() { return [{ peer: peer, kind: "viewer", presence: mine, sameTab: true }].concat(others.map(function (o) { return { peer: o.peer, kind: "viewer", presence: o.presence, sameTab: false }; })); }
    function firePeers() { var l = list(); peersFns.slice().forEach(function (f) { try { f({ peers: l }); } catch (e) { console.error(e); } }); }
    function poll() {
      timer = null;
      if (stopped || (slow && Date.now() > idleUntil)) return;
      fetch("/api/room?r=" + encodeURIComponent(name) + "&p=" + peer + "&since=" + encodeURIComponent(JSON.stringify(since)), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || stopped) return;
          others = d.peers.filter(function (x) { return x.peer !== peer; });
          var key = JSON.stringify(others);
          d.msgs.sort(function (a, b) { return a.seq - b.seq; }).forEach(function (m) {
            if (m.seq > (since[m.peer] || 0)) since[m.peer] = m.seq;
            (topicFns[m.topic] || []).slice().forEach(function (f) { try { f({ peer: m.peer, data: m.data }); } catch (e) { console.error(e); } });
          });
          for (var k in since) if (!d.seqs[k]) delete since[k];
          if (key !== lastKey) { lastKey = key; firePeers(); }
        })
        .catch(function () {})
        .then(function () { if (!stopped && !timer) timer = setTimeout(poll, slow ? 5000 : document.hidden ? 2500 : 900); });
    }
    var nr = {
      presence: function (part) { mine = Object.assign({}, mine, part || {}); firePeers(); return post({ presence: part || {} }); },
      peers: function () { return list(); },
      onPeers: function (f) { peersFns.push(f); return function () { peersFns = peersFns.filter(function (x) { return x !== f; }); }; },
      on: function (topic, f) { (topicFns[topic] = topicFns[topic] || []).push(f); return function () { topicFns[topic] = (topicFns[topic] || []).filter(function (x) { return x !== f; }); }; },
      emit: function (topic, data) { return post({ emit: { topic: topic, data: data } }); },
      leave: function () { if (stopped) return Promise.resolve(); stopped = true; clearTimeout(timer); clearInterval(beat); return post({ leave: true }).catch(function () {}); },
      wake: function () { idleUntil = Date.now() + 120000; if (!timer && !stopped) poll(); }
    };
    function start() { poll(); beat = setInterval(function () { if (!stopped && (!slow || Date.now() < idleUntil || mine.hosting)) post({}).catch(function () {}); }, 4000); }
    if (slow) { start(); return nr; }
    return post({}).then(function () { start(); return nr; });
  }
  /* The top level is a shared "hall": hosts of public lobbies show up there for the Join screen. It only polls for a
     couple of minutes after someone opens that screen, and only hosts post to it, so idle visitors cost nothing. */
  function makeRoom() {
    var hall = null, hallFns = [];
    function getHall() { if (!hall) { hall = joinRoom("ptt-hall", true); hallFns.forEach(function (f) { hall.onPeers(f); }); } return hall; }
    return {
      join: function (name) { return joinRoom(name, false); },
      presence: function (part) { if (!hall && !(part && part.hosting)) return Promise.resolve(); var h = getHall(); if (part && part.hosting) h.wake(); return h.presence(part); },
      peers: function () { var h = getHall(); h.wake(); return h.peers(); },
      onPeers: function (f) { hallFns.push(f); if (hall) return hall.onPeers(f); return function () { hallFns = hallFns.filter(function (x) { return x !== f; }); }; }
    };
  }
  var room = makeRoom();
  window.claude = {
    use: function (n) {
      if (n === "tts") return Promise.resolve(null); /* no paid AI voices on the website: the game falls back to the device's own voices */
      if (n === "room") return Promise.resolve(room); /* lobbies work signed in or not */
      return me.then(function (m) {
        if (!m || !m.signedIn) return null;
        if (n === "user") return { id: function () { return Promise.resolve(m.id); }, profiles: function (ids) { var o = {}; (ids || []).forEach(function (i) { if (names[i]) o[i] = names[i]; }); return Promise.resolve(o); } };
        if (n === "db") return db;
        return null;
      });
    }
  };
})();
