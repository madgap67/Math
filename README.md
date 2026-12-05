# Social website

A static social website built with HTML, CSS, and JavaScript.

## Features

- Appwrite accounts and profile customization
- Friends, direct messages, and group conversations
- YouTube search and embedded video playback
- One-to-one WebRTC video calls using Appwrite messages for call signaling
- Group-chat moderation page for authorized moderators

## Video call notes

Video calls use browser camera/microphone permissions and peer-to-peer WebRTC. The current version uses public STUN servers and may not connect on every network. A TURN relay service is still needed for reliable connections across restrictive networks. Calls are not recorded by this site.

## Run locally

From this folder run `python3 -m http.server 8000`, then open http://localhost:8000.

## Publish

This is a static site. GitHub Pages or Netlify can deploy the repository directly from its root folder.

## YouTube note

YouTube search currently depends on community-run public services, which may be unavailable on some networks.
