(() => {
  const audio = document.getElementById("music-audio");
  const list = document.getElementById("music-playlist");
  const status = document.getElementById("music-status");
  const current = document.getElementById("music-current");
  const searchInput = document.getElementById("music-search");
  const searchButton = document.getElementById("music-search-button");
  const previous = document.getElementById("music-previous");
  const next = document.getElementById("music-next");
  const shuffleButton = document.getElementById("music-shuffle");
  const repeatButton = document.getElementById("music-repeat");
  if (!audio || !list || !searchInput) return;

  let tracks = [];
  let index = -1;
  let shuffle = false;
  let repeat = false;
  let searchNumber = 0;

  function render() {
    list.replaceChildren();
    tracks.forEach((track, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "music-track" + (i === index ? " active" : "");
      const name = document.createElement("span");
      name.textContent = track.title;
      const detail = document.createElement("small");
      detail.textContent = i === index ? "NOW PLAYING" : (track.creator || "OPEN LICENSE");
      button.append(name, detail);
      button.addEventListener("click", () => play(i));
      list.append(button);
    });
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "music-empty";
      empty.textContent = "Search the online catalog to find music.";
      list.append(empty);
    }
    previous.disabled = tracks.length < 2;
    next.disabled = tracks.length < 2;
  }

  function play(i) {
    if (i < 0 || i >= tracks.length) return;
    index = i;
    audio.src = tracks[i].url;
    current.textContent = tracks[i].title;
    status.textContent = "Streaming from Internet Archive. Track rights and details are shown with the result.";
    render();
    audio.play().catch(() => {
      status.textContent = "Press Play to start streaming. Some archive tracks may be temporarily unavailable.";
    });
  }

  function advance() {
    if (!tracks.length) return;
    if (shuffle && tracks.length > 1) {
      let choice = index;
      while (choice === index) choice = Math.floor(Math.random() * tracks.length);
      play(choice);
    } else if (index < tracks.length - 1) play(index + 1);
    else if (repeat) play(0);
    else {
      current.textContent = "Nothing playing";
      status.textContent = "Playlist finished.";
    }
  }

  function allowedLicense(value) {
    const license = String(value || "").toLowerCase();
    return license.includes("publicdomain") ||
      license.includes("creativecommons.org/licenses/by/") ||
      license.includes("creativecommons.org/licenses/by-sa/");
  }

  async function search() {
    const run = ++searchNumber;
    const term = searchInput.value.trim();
    status.textContent = "Searching the online music catalog…";
    searchButton.disabled = true;
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "music-empty";
    loading.textContent = "Finding tracks…";
    list.append(loading);
    try {
      const params = new URLSearchParams();
      let query = "mediatype:audio AND licenseurl:http*";
      if (term) {
        const safe = term.replace(/[+!(){}\[\]^"~*?:\\/]/g, " ").trim().split(/\s+/).filter(Boolean).slice(0, 5);
        if (safe.length) query += " AND (" + safe.map(word => 'title:(' + word + ') OR creator:(' + word + ')').join(" AND ") + ")";
      }
      params.set("q", query);
      params.append("fl[]", "identifier");
      params.append("fl[]", "title");
      params.append("fl[]", "creator");
      params.append("fl[]", "licenseurl");
      params.set("sort[]", "downloads desc");
      params.set("rows", "40");
      params.set("page", "1");
      params.set("output", "json");
      const response = await fetch("https://archive.org/advancedsearch.php?" + params.toString());
      if (!response.ok) throw new Error("Catalog search failed");
      const data = await response.json();
      const docs = (data.response?.docs || []).filter(item => allowedLicense(item.licenseurl));
      const found = await Promise.all(docs.slice(0, 18).map(async item => {
        try {
          const metaResponse = await fetch("https://archive.org/metadata/" + encodeURIComponent(item.identifier));
          if (!metaResponse.ok) return null;
          const metadata = await metaResponse.json();
          const file = (metadata.files || []).find(f =>
            /\.mp3$/i.test(f.name || "") && !f.name.startsWith("__") &&
            !f.name.endsWith("_spectrogram.png") && Number(f.size || 0) > 1000
          );
          if (!file) return null;
          return {
            title: item.title || metadata.metadata?.title || item.identifier,
            creator: Array.isArray(item.creator) ? item.creator[0] : (item.creator || ""),
            license: item.licenseurl,
            url: "https://archive.org/download/" + encodeURIComponent(item.identifier) + "/" + encodeURIComponent(file.name)
          };
        } catch (_) { return null; }
      }));
      if (run !== searchNumber) return;
      tracks = found.filter(Boolean);
      index = -1;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      current.textContent = "Choose a track";
      status.textContent = tracks.length
        ? tracks.length + " online tracks found. Select one to stream."
        : "No playable tracks found. Try a different search.";
      render();
    } catch (_) {
      if (run === searchNumber) {
        status.textContent = "Couldn't reach the online catalog. Check your connection and try again.";
        list.replaceChildren();
      }
    } finally {
      if (run === searchNumber) searchButton.disabled = false;
    }
  }

  searchButton.addEventListener("click", search);
  searchInput.addEventListener("keydown", event => { if (event.key === "Enter") search(); });
  previous.addEventListener("click", () => tracks.length && play(index <= 0 ? tracks.length - 1 : index - 1));
  next.addEventListener("click", advance);
  audio.addEventListener("ended", advance);
  shuffleButton.addEventListener("click", () => {
    shuffle = !shuffle;
    shuffleButton.classList.toggle("active", shuffle);
    shuffleButton.setAttribute("aria-pressed", String(shuffle));
    status.textContent = shuffle ? "Shuffle is on." : "Shuffle is off.";
  });
  repeatButton.addEventListener("click", () => {
    repeat = !repeat;
    repeatButton.classList.toggle("active", repeat);
    repeatButton.setAttribute("aria-pressed", String(repeat));
    status.textContent = repeat ? "Repeat playlist is on." : "Repeat playlist is off.";
  });
  render();
  search();
})();