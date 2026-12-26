/** What the oval board moves with: each is a press, a glow, or something that just happened. */
export const OVAL_CSS = `
[data-oval], [data-oval] * { box-sizing: border-box; }
[data-oval] button { user-select: none; -webkit-user-select: none; cursor: pointer; }
.iw-press:active {
  transform: translateY(3px);
}
@keyframes iw-breathe {
  50% {
    transform: scale(1.18);
  }
}
@keyframes iw-warn {
  50% {
    opacity: 0.25;
  }
}
.iw-glow {
  animation: iw-breathe 1.3s ease-in-out infinite;
}
.iw-new {
  animation: iw-breathe 0.9s ease-in-out infinite;
  box-shadow: 0 0 0 3px #ffe08a !important;
}
@keyframes iw-hop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: translateY(-7px) scale(1.16);
  }
  100% {
    transform: none;
  }
}
@keyframes iw-gone {
  30% {
    transform: scale(1.25);
  }
  100% {
    transform: scale(0) rotate(40deg);
    opacity: 0;
  }
}
@keyframes iw-burst {
  from {
    transform: scale(0.3);
    opacity: 0.9;
  }
  to {
    transform: scale(1.7);
    opacity: 0;
  }
}
@keyframes iw-shake {
  20%,
  60% {
    transform: translateX(-4px) rotate(-5deg);
  }
  40%,
  80% {
    transform: translateX(4px) rotate(5deg);
  }
}
@keyframes iw-minus {
  from {
    transform: translateY(6px) scale(0.6);
  }
  30% {
    transform: translateY(-6px) scale(1.2);
  }
  to {
    transform: translateY(-14px);
    opacity: 0;
  }
}
.iw-hop {
  animation: iw-hop 0.42s ease-out;
}
.iw-gone {
  animation: iw-gone 0.5s ease-in forwards;
}
.iw-burst {
  position: absolute;
  left: -22px;
  top: -22px;
  width: 44px;
  height: 44px;
  box-sizing: border-box;
  border: 3px solid #6fe9cb;
  border-radius: 50%;
  animation: iw-burst 0.6s ease-out forwards;
}
.iw-shake {
  animation: iw-shake 0.5s ease-in-out;
}
.iw-minus {
  position: absolute;
  z-index: 5;
  left: -12px;
  top: -14px;
  color: #ff8a6b;
  font:
    900 24px/1 Nunito,
    sans-serif;
  text-shadow:
    0 0 3px #000,
    0 2px 3px #000;
  animation: iw-minus 0.75s ease-out forwards;
}
.iw-warn {
  animation: iw-warn 1.1s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .iw-glow,
  .iw-new,
  .iw-warn,
  .iw-hop,
  .iw-shake {
    animation: none;
  }
}
`;
