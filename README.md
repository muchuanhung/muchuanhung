### Hi there, I am Mu Chuan Hung 👋
- **Frontend architecture:** React / Next.js, CSR/SSR trade-offs, performance
- **AI-assisted delivery:** Claude Skills, MCP tool integration, modular AI workflows ([`make-demo-video`](https://github.com/muchuanhung/make-demo-video))
- **Shipped:** enterprise WMS rebuild, React Native app on the App Store
- **Moving toward:** senior / architect track — system design and full-stack

## Featured project: make-demo-video

[make-demo-video](https://github.com/muchuanhung/make-demo-video) is a Claude Code plugin that turns a repo, URL or document into a short demo video.

- **Computed, not recorded:** a JSON storyboard drives the video. It renders frame by frame in a browser, and ffmpeg joins the frames. Change a caption and re-render.
- **Reviewable:** the storyboard is plain text, so an edit to a video can be diffed like code.
- **Tested where it runs:** CI renders real videos on Linux and Windows.

**Merged into 4 open-source READMEs** (click for the pull request; these are contributions, not endorsements):

<table>
  <tr>
    <td width="25%" align="center"><a href="https://github.com/jgravelle/jcodemunch-mcp/pull/1787"><img src="./assets/readme-demos/jcodemunch.png" alt="Intro scene: the name jCodeMunch beside its website on a phone"></a><br><a href="https://github.com/jgravelle/jcodemunch-mcp/pull/1787">jCodeMunch</a></td>
    <td width="25%" align="center"><a href="https://github.com/zereight/gitlab-mcp/pull/1224"><img src="./assets/readme-demos/gitlab-mcp.png" alt="Claude Code listing three open merge requests through gitlab-mcp"></a><br><a href="https://github.com/zereight/gitlab-mcp/pull/1224">gitlab-mcp</a></td>
    <td width="25%" align="center"><a href="https://github.com/Syngnat/GoNavi/pull/1712"><img src="./assets/readme-demos/gonavi.png" alt="Scene reading MySQL to Kafka, one window, beside the GoNavi website on a phone"></a><br><a href="https://github.com/Syngnat/GoNavi/pull/1712">GoNavi</a></td>
    <td width="25%" align="center"><a href="https://github.com/AThevon/TokenEater/pull/370"><img src="./assets/readme-demos/tokeneater.png" alt="Scene reading Build the popover you want over TokenEater's popover templates"></a><br><a href="https://github.com/AThevon/TokenEater/pull/370">TokenEater</a></td>
  </tr>
</table>

## Dawnline

[Dawnline](https://github.com/muchuanhung/dawnline) ([live site](https://dawnline-tw.vercel.app)) checks a cycling, running or hiking route in Taiwan before you set out. Upload a GPX file and each segment is marked safe, caution, danger or undetermined.

- **Four kinds of live data on one route:** township forecasts, rain gauges, radar rainfall and road events, matched to when you'd reach each segment.
- **Missing data never reads as safe:** stale or absent data becomes "undetermined", with the reason. The rules are plain code, no LLM.
- **Stack:** Next.js on Vercel, FastAPI and MySQL on AWS, with automatic rollback when a deploy fails its health check.

## Contact
<a href="https://www.linkedin.com/in/muchuanhung/">
  <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=LinkedIn&logoColor=white">
</a>
<a href="mailto:mu.chuan.hung@gmail.com">
  <img src="https://img.shields.io/badge/mu.chuan.hung@gmail.com-fafafa?style=for-the-badge&logo=Gmail&logoColor=#EA4335">
</a>
<a href="https://medium.com/@mu-chuan-hung">
 <img src="https://img.shields.io/badge/Medium-black?style=for-the-badge&logo=Medium&logoColor=#EA4335">
</a>

## Summary
<p align="center">
  <img src="./github-wrapped-card/assets/wrapped.svg" width="860" alt="My GitHub Wrapped">
</p>
