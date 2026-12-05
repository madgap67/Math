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
  if (!audio || !list || !searchInput || !searchButton || !status || !current) return;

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
      detail.textContent = i === index ? "NOW PLAYING" : (track.creator || "Internet Archive");
      button.append(name, detail);
      button.addEventListener("click", () => play(i));
      list.append(button);
    });
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "music-empty";
      empty.textContent = "No playable tracks found. Try another search, such as jazz, piano, or classical.";
      list.append(empty);
    }
    if (previous) previous.disabled = tracks.length < 2;
    if (next) next.disabled = tracks.length < 2;
  }

  function play(i) {
    if (i < 0 || i >= tracks.length) return;
    index = i;
    audio.src = tracks[i].url;
    audio.load();
    current.textContent = tracks[i].title;
    status.textContent = "Loading audio…";
    render();
    const attempt = audio.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(() => {
        status.textContent = "Playing · " + (tracks[i].creator || "Internet Archive");
      }).catch(() => {
        status.textContent = "Tap Play in the audio controls to start this track.";
      });
    }
  }

  function advance() {
    if (!tracks.length) return;
    if (shuffle && tracks.length > 1) {
      let choice = index;
      while (choice === index) choice = Math.floor(Math.random() * tracks.length);
      play(choice);
    } else if (index < tracks.length - 1) {
      play(index + 1);
    } else if (repeat) {
      play(0);
    } else {
      current.textContent = "Playlist finished";
      status.textContent = "Choose another track or turn on Repeat.";
    }
  }

  function licenseText(value) {
    return (Array.isArray(value) ? value.join(" ") : String(value || "")).toLowerCase();
  }

  function allowedLicense(value) {
    const license = licenseText(value);
    return license.includes("publicdomain") ||
      license.includes("creativecommons.org/publicdomain/zero/") ||
      /creativecommons\.org\/licenses\/by(-sa)?\//.test(license);
  }

  function playableFile(file) {
    const name = String(file.name || "");
    const format = String(file.format || "").toLowerCase();
    return /\.(mp3|ogg|oga|m4a)$/i.test(name) ||
      format.includes("mp3") || format.includes("ogg vorbis") ||
      format.includes("aac") || format.includes("m4a");
  }

  function fileUrl(identifier, filename) {
    return "https://archive.org/download/" + encodeURIComponent(identifier) + "/" +
      String(filename).split("/").map(encodeURIComponent).join("/");
  }

  async function fetchItem(item) {
    const response = await fetch("https://archive.org/metadata/" + encodeURIComponent(item.identifier));
    if (!response.ok) return null;
    const metadata = await response.json();
    const license = item.licenseurl || metadata.metadata?.licenseurl || "";
    if (!allowedLicense(license)) return null;

    const files = (metadata.files || []).filter(file =>
      playableFile(file) && !String(file.name || "").startsWith("__") &&
      !String(file.name || "").toLowerCase().includes("sample") &&
      (!file.size || Number(file.size) > 1000)
    );
    if (!files.length) return null;

    files.sort((a, b) => {
      const rank = file => /\.mp3$/i.test(file.name || "") ? 0 :
        /\.(m4a|ogg|oga)$/i.test(file.name || "") ? 1 : 2;
      return rank(a) - rank(b);
    });

    const creatorValue = metadata.metadata?.creator || item.creator || "";
    return {
      title: String(metadata.metadata?.title || item.title || item.identifier),
      creator: Array.isArray(creatorValue) ? creatorValue.join(", ") : String(creatorValue),
      url: fileUrl(item.identifier, files[0].name),
      page: "https://archive.org/details/" + encodeURIComponent(item.identifier)
    };
  }

  async function search() {
    const run = ++searchNumber;
    const term = searchInput.value.trim().replace(/[+!(){}\[\]^"~*?:\\/]/g, " ").replace(/\s+/g, " ").slice(0, 60);
    status.textContent = "Searching the open music catalog…";
    searchButton.disabled = true;
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "music-empty";
    loading.textContent = "Looking for playable, openly licensed music…";
    list.append(loading);

    try {
      const params = new URLSearchParams();
      let query = "mediatype:audio";
      if (term) query += ' AND (title:(' + term + ') OR creator:(' + term + ') OR subject:(' + term + '))';
      params.set("q", query);
      ["identifier", "title", "licenseurl", "downloads"].forEach(field => params.append("fl[]", field));
      params.set("sort[]", "downloads desc");
      params.set("rows", "750");
      params.set("page", "1");
      params.set("output", "json");

      const response = await fetch("https://archive.org/advancedsearch.php?" + params.toString());
      if (!response.ok) throw new Error("Catalog returned HTTP " + response.status);
      const data = await response.json();
      const docs = (data.response?.docs || []).filter(item => allowedLicense(item.licenseurl));
      const results = [];
      // Keep requests in small batches so mobile connections are less likely to time out.
      for (let start = 0; start < Math.min(docs.length, 750); start += 10) {
        const batch = await Promise.all(docs.slice(start, start + 10).map(item =>
          fetchItem(item).catch(() => null)
        ));
        results.push(...batch.filter(Boolean));
        if (run !== searchNumber) return;
        if (results.length >= 180) break;
      }

      if (run !== searchNumber) return;
      tracks = results;
      index = -1;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      current.textContent = "Choose a track";
      status.textContent = tracks.length
        ? tracks.length + " playable tracks found. Select one to listen."
        : "No playable tracks found for that search. Try a broader term like jazz, piano, or classical.";
      render();
    } catch (error) {
      if (run === searchNumber) {
        console.error("Arcade music search failed:", error);
        status.textContent = "Music search couldn't connect. Check your connection and tap Search again.";
        tracks = [];
        render();
      }
    } finally {
      if (run === searchNumber) searchButton.disabled = false;
    }
  }

  document.querySelectorAll(".music-genre").forEach(button => {
    button.addEventListener("click", () => {
      searchInput.value = button.dataset.query || "";
      search();
    });
  });
  searchButton.addEventListener("click", search);
  searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") search();
  });
  if (previous) previous.addEventListener("click", () => {
    if (tracks.length) play(index <= 0 ? tracks.length - 1 : index - 1);
  });
  if (next) next.addEventListener("click", advance);
  audio.addEventListener("ended", advance);
  audio.addEventListener("error", () => {
    if (index >= 0 && tracks[index]) status.textContent = "This audio file is unavailable. Choose another track.";
  });
  if (shuffleButton) shuffleButton.addEventListener("click", () => {
    shuffle = !shuffle;
    shuffleButton.classList.toggle("active", shuffle);
    shuffleButton.setAttribute("aria-pressed", String(shuffle));
    status.textContent = shuffle ? "Shuffle is on." : "Shuffle is off.";
  });
  if (repeatButton) repeatButton.addEventListener("click", () => {
    repeat = !repeat;
    repeatButton.classList.toggle("active", repeat);
    repeatButton.setAttribute("aria-pressed", String(repeat));
    status.textContent = repeat ? "Repeat playlist is on." : "Repeat playlist is off.";
  });

  render();
  search();
})();