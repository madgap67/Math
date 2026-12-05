(() => {
  const picker = document.getElementById("music-files");
  const audio = document.getElementById("music-audio");
  const list = document.getElementById("music-playlist");
  const status = document.getElementById("music-status");
  const current = document.getElementById("music-current");
  const previous = document.getElementById("music-previous");
  const next = document.getElementById("music-next");
  const shuffleButton = document.getElementById("music-shuffle");
  const repeatButton = document.getElementById("music-repeat");
  const clearButton = document.getElementById("music-clear");
  if (!picker || !audio) return;

  let tracks = [];
  let index = -1;
  let shuffle = false;
  let repeat = false;

  function render() {
    list.replaceChildren();
    tracks.forEach((track, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "music-track" + (i === index ? " active" : "");
      button.setAttribute("aria-current", i === index ? "true" : "false");
      const name = document.createElement("span");
      name.textContent = track.name;
      const number = document.createElement("small");
      number.textContent = i === index ? "NOW PLAYING" : "TRACK " + (i + 1);
      button.append(name, number);
      button.addEventListener("click", () => play(i));
      list.append(button);
    });
    if (!tracks.length) {
      const empty = document.createElement("p");
      empty.className = "music-empty";
      empty.textContent = "Your playlist is empty. Choose audio files from your device to get started.";
      list.append(empty);
    }
    previous.disabled = tracks.length < 2;
    next.disabled = tracks.length < 2;
    clearButton.disabled = tracks.length === 0;
  }

  function play(i) {
    if (i < 0 || i >= tracks.length) return;
    index = i;
    audio.src = tracks[index].url;
    current.textContent = tracks[index].name;
    status.textContent = "Playing from your device. Your files are not uploaded.";
    render();
    audio.play().catch(() => {
      status.textContent = "Press Play on the audio controls to start this track.";
    });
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
      status.textContent = "Playlist finished.";
      current.textContent = "Nothing playing";
    }
  }

  picker.addEventListener("change", () => {
    const files = Array.from(picker.files || []).filter(file => file.type.startsWith("audio/"));
    if (!files.length) {
      status.textContent = "Choose audio files such as MP3, M4A, WAV, or OGG.";
      return;
    }
    tracks.forEach(track => URL.revokeObjectURL(track.url));
    tracks = files.map(file => ({ name: file.name, url: URL.createObjectURL(file) }));
    index = -1;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    current.textContent = "Choose a track";
    status.textContent = tracks.length + " track(s) added. Select one to play.";
    render();
    picker.value = "";
  });

  previous.addEventListener("click", () => {
    if (!tracks.length) return;
    play(index <= 0 ? tracks.length - 1 : index - 1);
  });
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
  clearButton.addEventListener("click", () => {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    tracks.forEach(track => URL.revokeObjectURL(track.url));
    tracks = [];
    index = -1;
    current.textContent = "Nothing playing";
    status.textContent = "Playlist cleared.";
    render();
  });
  window.addEventListener("pagehide", () => tracks.forEach(track => URL.revokeObjectURL(track.url)));
  render();
})();