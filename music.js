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
      detail.textContent = i === index ? "NOW PLAYING" : (track.creator || "OPEN LICENSE");
      button.append(name, detail);
      button.addEventListener("click", () => play(i));
      list.append(button);
    });
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "music-empty";
      empty.textContent = "No tracks to show yet. Search for an artist, song, or genre.";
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
    status.textContent = "Loading track from Internet Archive…";
    render();
    const attempt = audio.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.then(() => {
        status.textContent = "Playing · " + (tracks[i].creator || "Internet Archive");
      }).catch(() => {
        status.textContent = "Couldn't start automatically. Press Play on the audio controls.";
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
      current.textContent = "Nothing playing";
      status.textContent = "Playlist finished.";
    }
  }

  function licenseText(value) {
    return (Array.isArray(value) ? value.join(" ") : String(value || "")).toLowerCase();
  }

  function allowedLicense(value) {
    const license = licenseText(value);
    return license.includes("publicdomain") ||
      license.includes("creativecommons.org/publicdomain/zero/") ||
      license.includes("creativecommons.org/licenses/by/") ||
      license.includes("creativecommons.org/licenses/by-sa/");
  }

  function playableFile(file) {
    const name = String(file.name || "");
    const format = String(file.format || "").toLowerCase();
    return /\.(mp3|ogg|oga|m4a|mp4)$/i.test(name) ||
      format.includes("mp3") || format.includes("ogg vorbis") ||
      format.includes("aac") || format.includes("m4a");
  }

  function fileUrl(identifier, filename) {
    return "https://archive.org/download/" + encodeURIComponent(identifier) + "/" +
      String(filename).split("/").map(encodeURIComponent).join("/");
  }

  async function search() {
    const run = ++searchNumber;
    const term = searchInput.value.trim();
    status.textContent = "Searching the open music catalog…";
    searchButton.disabled = true;
    list.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "music-empty";
    loading.textContent = "Finding playable, openly licensed tracks…";
    list.append(loading);

    try {
      const params = new URLSearchParams();
      let query = "mediatype:audio";
      if (term) {
        const clean = term.replace(/[+!(){}\[\]^"~*?:\\/]/g, " ").trim().replace(/\s+/g, " ").slice(0, 80);
        if (clean) query += ' AND (title:"' + clean + '" OR creator:"' + clean + '")';
      }
      params.set("q", query);
      ["identifier", "title", "creator", "licenseurl"].forEach(field => params.append("fl[]", field));
      params.set("sort[]", "downloads desc");
      params.set("rows", "100");
      params.set("page", "1");
      params.set("output", "json");

      const response = await fetch("https://archive.org/advancedsearch.php?" + params.toString());
      if (!response.ok) throw new Error("The catalog returned HTTP " + response.status);
      const data = await response.json();
      const docs = (data.response?.docs || []).filter(item => allowedLicense(item.licenseurl));
      const candidates = docs.slice(0, 35);

      const found = await Promise.all(candidates.map(async item => {
        try {
          const metaResponse = await fetch("https://archive.org/metadata/" + encodeURIComponent(item.identifier));
          if (!metaResponse.ok) return null;
          const metadata = await metaResponse.json();
          const files = (metadata.files || []).filter(file =>
            playableFile(file) && !String(file.name || "").startsWith("__") &&
            Number(file.size || 0) > 1000
          );
          if (!files.length) return null;
          files.sort((a, b) => {
            const rank = file => /\.mp3$/i.test(file.name || "") ? 0 :
              /\.(m4a|mp4)$/i.test(file.name || "") ? 1 : 2;
            return rank(a) - rank(b);
          });
          const file = files[0];
          return {
            title: item.title || metadata.metadata?.title || item.identifier,
            creator: Array.isArray(item.creator) ? item.creator.join(", ") : (item.creator || ""),
            license: licenseText(item.licenseurl),
            url: fileUrl(item.identifier, file.name),
            page: "https://archive.org/details/" + encodeURIComponent(item.identifier)
          };
        } catch (_) {
          return null;
        }
      }));

      if (run !== searchNumber) return;
      tracks = found.filter(Boolean);
      index = -1;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      current.textContent = "Choose a track";
      status.textContent = tracks.length
        ? tracks.length + " playable open-license tracks found. Select one to play."
        : "No playable open-license tracks found. Try a broader search, such as jazz, piano, or classical.";
      render();
    } catch (error) {
      if (run === searchNumber) {
        console.error("Arcade music search failed:", error);
        status.textContent = "The music catalog couldn't be reached. Check your connection and try again.";
        list.replaceChildren();
        render();
      }
    } finally {
      if (run === searchNumber) searchButton.disabled = false;
    }
  }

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
    if (index >= 0 && tracks[index]) {
      status.textContent = "This audio file is unavailable. Try another track.";
    }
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