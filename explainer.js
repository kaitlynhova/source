(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = value => Math.max(0, Math.min(1, value));

  function buildNetwork(figure) {
    const map = figure.querySelector(".network-map");
    const wires = figure.querySelector(".network-wires");
    const track = figure.querySelector(".thread-track");
    const hub = figure.querySelector(".hub");
    const readout = figure.querySelector(".network-readout");
    const control = figure.querySelector(".network-play");
    const svgElement = tag => document.createElementNS("http://www.w3.org/2000/svg", tag);
    const beat = 1950;
    // Phones lay the thread down the middle; each source wires straight to its own stop.
    const spine = matchMedia("(max-width: 40.625rem)");
    const sources = [...figure.querySelectorAll(".source-key > div")].map((entry, index, entries) => {
      const name = entry.querySelector("dt").textContent;
      const aspect = entry.querySelector("dd").textContent;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = name;
      button.setAttribute("aria-label", name + " — " + aspect);
      entry.querySelector("dt").replaceChildren(button);
      button.addEventListener("click", () => follow(index));

      const wire = svgElement("path");
      wire.classList.add("network-wire");
      wires.append(wire);
      const slot = document.createElement("i");
      slot.style.setProperty("--position", (index + 1) / (entries.length + 1) * 100 + "%");
      track.append(slot);
      return { name, aspect, button, wire, slot };
    });
    const packet = svgElement("circle");
    packet.classList.add("packet");
    packet.setAttribute("r", "5");
    wires.append(packet);
    const annotation = document.createElement("span");
    annotation.className = "aspect-tag";
    track.after(annotation);

    const duration = sources.length * beat;
    let time = motion.matches ? duration : 0;
    let limit = duration;
    let selected = -1;
    let visible = false;
    let playing = !motion.matches;
    let previous = null;
    let frame = 0;
    let junction;

    function layout() {
      const bounds = map.getBoundingClientRect();
      const here = element => {
        const r = element.getBoundingClientRect();
        return { x: r.left + r.width / 2 - bounds.left, y: r.top + r.height / 2 - bounds.top };
      };
      junction = here(hub);
      wires.setAttribute("viewBox", [0, 0, bounds.width, bounds.height].join(" "));
      sources.forEach(source => {
        const r = source.button.getBoundingClientRect();
        source.destination = here(source.slot);
        source.junction = spine.matches ? source.destination : junction;
        const end = source.junction;
        const x = (r.left + r.right) / 2 < end.x ? r.right - bounds.left : r.left - bounds.left;
        const y = r.top + r.height / 2 - bounds.top;
        const dx = end.x - x;
        const bend = spine.matches ? .5 : .37;
        source.wire.setAttribute("d", `M ${x} ${y} C ${x + dx * .5} ${y}, ${end.x - dx * bend} ${end.y}, ${end.x} ${end.y}`);
        source.length = source.wire.getTotalLength();
      });
      paint();
    }

    function paint() {
      const index = Math.min(Math.floor(time / beat), sources.length - 1);
      const source = sources[index];
      const progress = Math.min(1, (time - index * beat) / beat);
      if (index !== selected) {
        selected = index;
        sources.forEach((s, i) => {
          s.button.setAttribute("aria-pressed", String(i === index));
          s.wire.classList.toggle("selected", i === index);
        });
        wires.insertBefore(source.wire, packet);
        readout.textContent = source.name + " · " + source.aspect;
        annotation.textContent = source.aspect;
        annotation.style.setProperty("--position", source.slot.style.getPropertyValue("--position"));
      }
      const arrived = progress >= .76;
      sources.forEach((s, i) => {
        s.slot.classList.toggle("received", motion.matches || i < index || (i === index && arrived));
        s.slot.classList.toggle("current", i === index && arrived);
      });
      annotation.classList.toggle("arrived", arrived);
      packet.style.visibility = arrived || motion.matches ? "hidden" : "visible";
      if (!arrived && !motion.matches) {
        const along = clamp((progress - .52) / .24);
        const point = progress < .52
          ? source.wire.getPointAtLength(source.length * clamp(progress / .52))
          : { x: source.junction.x + (source.destination.x - source.junction.x) * along,
              y: source.junction.y + (source.destination.y - source.junction.y) * along };
        packet.setAttribute("cx", point.x);
        packet.setAttribute("cy", point.y);
      }
    }

    function tick(now) {
      frame = 0;
      if (previous !== null) time = Math.min(limit, time + now - previous);
      previous = now;
      paint();
      if (time >= limit) {
        playing = false;
        schedule();
      } else {
        frame = requestAnimationFrame(tick);
      }
    }

    function schedule() {
      control.hidden = motion.matches;
      control.textContent = playing ? "Pause animation" : time >= duration ? "Replay animation" : "Play animation";
      if (playing && visible && !document.hidden && !motion.matches) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = null;
      }
    }

    function follow(index) {
      limit = (index + .98) * beat;
      time = motion.matches ? limit : index * beat;
      previous = null;
      playing = !motion.matches;
      paint();
      schedule();
    }

    control.addEventListener("click", () => {
      if (time >= duration) time = 0;
      limit = duration;
      playing = !playing;
      previous = null;
      paint();
      schedule();
    });
    motion.addEventListener("change", () => {
      playing = false;
      if (motion.matches) time = duration;
      paint();
      schedule();
    });
    figure.classList.add("network-ready");
    layout();
    new ResizeObserver(layout).observe(map);
    document.fonts.ready.then(layout);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(map);
    document.addEventListener("visibilitychange", schedule);
    schedule();
  }

  function buildClippingPress(figure) {
    const total = figure.querySelector(".loose-tabs").children.length;
    const count = figure.querySelector(".tab-count b");
    const unit = figure.querySelector(".tab-count span");
    const toggle = figure.querySelector(".clip-toggle");
    let progress = -1;
    let manual = false;
    let tween = 0;
    let scrollFrame = 0;

    function draw(value) {
      const next = clamp(value);
      if (next === progress) return;
      progress = next;
      const gather = progress * progress * (3 - 2 * progress);
      figure.style.setProperty("--gather", gather.toFixed(4));
      const remaining = Math.round(total - (total - 1) * gather);
      if (Number(count.textContent) !== remaining) {
        count.textContent = remaining;
        unit.textContent = remaining === 1 ? "thread" : "tabs open";
      }
      figure.classList.toggle("gathered", remaining === 1);
      const action = progress < .5 ? "Gather clippings" : "Show open tabs";
      if (toggle.textContent !== action) toggle.textContent = action;
    }

    function drawScroll() {
      scrollFrame = 0;
      if (manual && tween) return;
      const bounds = figure.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight) {
        manual = false;
        return;
      }
      const approach = motion.matches ? 0 : clamp(bounds.top / innerHeight);
      figure.style.setProperty("--approach", approach.toFixed(4));
      if (!manual) draw(motion.matches ? 0 : -bounds.top / (bounds.height * .38));
    }
    function onScroll() {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(drawScroll);
    }
    toggle.addEventListener("click", () => {
      manual = true;
      cancelAnimationFrame(tween);
      tween = 0;
      const from = progress;
      const to = from < .5 ? 1 : 0;
      if (motion.matches) { draw(to); return; }
      const start = performance.now();
      function advance(now) {
        const p = clamp((now - start) / 1150);
        draw(from + (to - from) * p);
        tween = p < 1 ? requestAnimationFrame(advance) : 0;
      }
      tween = requestAnimationFrame(advance);
    });
    draw(0);
    toggle.hidden = false;
    drawScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    motion.addEventListener("change", () => {
      cancelAnimationFrame(tween);
      tween = 0;
      manual = false;
      drawScroll();
    });
  }

  function buildStepThread(stage) {
    const svg = stage.querySelector(".process-thread");
    const route = svg.querySelector("#process-route");
    const reveal = svg.querySelector(".thread-reveal");
    const captions = [...svg.querySelectorAll("textPath")].map(text => ({
      text, guide: svg.querySelector(text.getAttribute("href"))
    }));
    // Each curve is drawn in the space between two articles, measured from its outgoing edge.
    const sweeps = [
      [[.19, .59], [.36, 1.54], [.61, -.51], [.81, .40]],
      [[.19, .24], [.34, 1.13], [.58, .99], [.81, .20]],
      [[.19, .31], [.41, -.42], [.58, 1.48], [.81, .62]]
    ];
    const rows = [...stage.querySelectorAll(".proof-step")];
    const markers = rows.map(row => row.querySelector(".step-number"));
    const point = (x, y) => Math.round(x * 10) / 10 + "," + Math.round(y * 10) / 10;
    let stops = [];
    let stations = [];
    let length = 0;
    let width = 0;
    let shown = 0;
    let frame = 0;
    let previousTime = 0;
    let visible = true;

    function layout() {
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const anchors = rows.map((row, index) => {
        const step = row.getBoundingClientRect();
        const mark = markers[index].getBoundingClientRect();
        return {
          x: mark.left + mark.width / 2 - box.left, y: mark.top + mark.height / 2 - box.top,
          top: step.top - box.top, bottom: step.bottom - box.top
        };
      });
      width = box.width;
      svg.setAttribute("viewBox", [0, 0, box.width, box.height].join(" "));
      const overshoot = Math.max(95, width * .28);
      const outsideLeft = -overshoot;
      const outsideRight = width + overshoot;
      const first = anchors[0];
      const strokeInset = Math.ceil(parseFloat(getComputedStyle(reveal).strokeWidth) / 2) + 1;
      const startY = Math.max(strokeInset, first.y - 125);
      let d = `M ${point(outsideLeft, startY)}`;
      stops = [{ y: startY, distance: 0 }];
      stations = [];

      function checkpoint(y, commands) {
        d += commands;
        route.setAttribute("d", d);
        const stop = { y, distance: route.getTotalLength() };
        stops.push(stop);
        return stop;
      }

      stations.push(checkpoint(first.y,
        ` C ${point(-overshoot * .28, startY)} ${point(first.x, startY)} ${point(first.x, first.y)}`));

      for (let i = 1; i < anchors.length; i++) {
        const from = anchors[i - 1];
        const to = anchors[i];
        const leftToRight = to.x > from.x;
        const start = leftToRight ? outsideLeft : outsideRight;
        const end = leftToRight ? outsideRight : outsideLeft;
        const gap = to.top - from.bottom;
        const at = (x, y) => point(start + (end - start) * x, from.bottom + gap * y);
        // Leave the viewport alongside the copy. The central sweep crosses only the gap between rows.
        checkpoint(from.bottom, ` C ${point(from.x, from.y + (from.bottom - from.y) * .55)} ${point(start, from.y + 24)} ${at(0, 0)}`);
        const [entryPoint, firstHandle, lastHandle, exitPoint] = sweeps[i - 1];
        const sweepStart = at(...entryPoint), sweepEnd = at(...exitPoint);
        const firstControl = at(...firstHandle), secondControl = at(...lastHandle);
        const sweep = `C ${firstControl} ${secondControl} ${sweepEnd}`;
        // Extend the end tangents so the return from outside the page joins the sweep smoothly.
        const extend = (anchor, handle, amount) => at(
          anchor[0] + amount * (anchor[0] - handle[0]),
          anchor[1] + amount * (anchor[1] - handle[1])
        );
        const enter = extend(entryPoint, firstHandle, .6);
        const exit = extend(exitPoint, lastHandle, .5);
        const caption = captions[i - 1];
        caption.start = checkpoint(from.bottom + gap * .18, ` C ${at(0, .54)} ${enter} ${sweepStart}`).distance;
        caption.length = checkpoint(to.top - gap * .18, ` ${sweep}`).distance - caption.start;
        checkpoint(to.top, ` C ${exit} ${at(1, .36)} ${at(1, 1)}`);
        caption.guide.setAttribute("d", leftToRight
          ? `M ${sweepStart} ${sweep}` : `M ${sweepEnd} C ${secondControl} ${firstControl} ${sweepStart}`);
        caption.forward = leftToRight;
        caption.halfWidth = caption.text.getComputedTextLength() / 2;
        stations.push(checkpoint(to.y,
          ` C ${point(end, to.top + (to.y - to.top) * .54)} ${point(to.x, to.y - 24)} ${point(to.x, to.y)}`));
      }
      const last = anchors[anchors.length - 1];
      const finishY = Math.min(box.height - strokeInset, last.bottom);
      length = checkpoint(finishY,
        ` C ${point(last.x, last.y + (finishY - last.y) * .6)} ${point(outsideRight * .96, finishY)} ${point(outsideRight, finishY)}`).distance;
      schedule();
    }

    function draw(now) {
      frame = 0;
      if (!length) return;
      const readingY = innerHeight * .62 - stage.getBoundingClientRect().top;
      const index = stops.findIndex(stop => stop.y >= readingY);
      let target = 1;
      if (motion.matches) {
        const nearest = stations.reduce((a, b) => Math.abs(a.y - readingY) < Math.abs(b.y - readingY) ? a : b);
        target = nearest.distance / length;
      } else if (index >= 0) {
        const before = stops[Math.max(0, index - 1)], after = stops[index];
        const between = clamp((readingY - before.y) / Math.max(1, after.y - before.y));
        target = (before.distance + (after.distance - before.distance) * between) / length;
      }
      const elapsed = previousTime ? Math.min(64, now - previousTime) : 16;
      const delta = target - shown;
      shown = motion.matches || !visible || Math.abs(delta) < .0005
        ? target : shown + delta * (1 - Math.exp(-elapsed / 95));
      const distance = shown * length;
      const span = Math.min(length * .38, Math.max(width * 1.53, innerHeight * 1.05));
      const tail = clamp((distance - span * .53) / length);
      const lead = clamp((distance + span * .47) / length);
      reveal.style.strokeDasharray = `${lead - tail} 1`;
      reveal.style.strokeDashoffset = -tail;
      markers.forEach((marker, i) => marker.classList.toggle("reached", distance + 1 >= stations[i].distance));
      captions.forEach((caption, i) => {
        const start = stations[i].distance;
        const through = clamp((distance - start) / (stations[i + 1].distance - start));
        const position = motion.matches ? .5 : .4 + through * .2;
        const offset = caption.forward ? position : 1 - position;
        caption.text.setAttribute("startOffset", (offset * 100).toFixed(2) + "%");
        const center = caption.start + caption.length * position;
        const room = Math.min(center - tail * length, lead * length - center) - caption.halfWidth;
        caption.text.parentElement.style.opacity = clamp(room / 50);
      });
      previousTime = shown === target ? 0 : now;
      if (shown !== target) schedule();
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    stage.classList.add("thread-ready");
    layout();
    const sizes = new ResizeObserver(layout);
    [stage, ...rows].forEach(element => sizes.observe(element));
    document.fonts.ready.then(layout);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(stage);
    window.addEventListener("scroll", () => { if (visible) schedule(); }, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
  }

  function animateSteps() {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("playing");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: .3 });
    for (const panel of document.querySelectorAll(".proof-panel")) {
      const replay = document.createElement("button");
      replay.type = "button";
      replay.className = "press-control proof-replay";
      replay.textContent = "Replay step";
      replay.setAttribute("aria-label", "Replay step: " + panel.querySelector("figcaption").textContent);
      replay.hidden = motion.matches;
      replay.addEventListener("click", () => {
        const evidence = panel.querySelector("details");
        if (evidence) evidence.open = true;
        panel.classList.remove("playing");
        // Commit the end state before restarting the same CSS sequence.
        panel.getBoundingClientRect();
        panel.classList.add("playing");
      });
      panel.append(replay);
      motion.addEventListener("change", () => { replay.hidden = motion.matches; });
      observer.observe(panel);
    }
  }

  buildNetwork(document.querySelector(".network"));
  document.querySelectorAll(".clipping-press:not([hidden])").forEach(buildClippingPress);
  animateSteps();
  buildStepThread(document.querySelector(".thread-stage"));
})();
