import { useEffect, useId, useRef } from "react";
import "./miso-cat.css";

export type MisoCatProps = {
  name?: string;
  variant?: "hero" | "companion";
  speaking?: boolean;
  reducedMotion?: boolean;
  onInteract?: () => void;
  onGreet?: () => void;
};

const GREETING_COOLDOWN_MS = 20_000;
const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function MisoCat({
  name = "Miso",
  variant = "hero",
  speaking = false,
  reducedMotion = false,
  onInteract,
  onGreet,
}: MisoCatProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const lastGreetingRef = useRef(-Infinity);
  // Each mounted cat needs its own paint servers, including during SSR hydration.
  const id = `miso-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const paint = (part: string) => `url(#${id}-${part})`;

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;
    let pointerX = 0;
    let pointerY = 0;

    const setLook = (x: number, y: number) => {
      button.style.setProperty("--miso-eye-x", `${x * 4}px`);
      button.style.setProperty("--miso-eye-y", `${y * 3}px`);
      button.style.setProperty("--miso-head-x", `${x * 2.5}px`);
      button.style.setProperty("--miso-head-y", `${y * 1.8}px`);
      button.style.setProperty("--miso-head-turn", `${x * 1.8}deg`);
    };

    const resetLook = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      setLook(0, 0);
    };

    const updateLook = () => {
      frame = null;
      if (reducedMotion || media.matches || document.hidden) return;
      const rect = button.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const reach = Math.max(180, rect.width * 0.9);
      setLook(
        clamp((pointerX - rect.left - rect.width / 2) / reach),
        clamp((pointerY - rect.top - rect.height * 0.43) / reach),
      );
    };

    const trackPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !event.isPrimary || document.hidden)
        return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      // Coalesce pointer events, never start a perpetual animation loop.
      if (frame === null) frame = window.requestAnimationFrame(updateLook);
    };
    const leaveWindow = (event: PointerEvent) => {
      if (event.relatedTarget === null) resetLook();
    };
    const syncMotionPreference = () => {
      window.removeEventListener("pointermove", trackPointer);
      resetLook();
      if (!reducedMotion && !media.matches) {
        window.addEventListener("pointermove", trackPointer, { passive: true });
      }
    };

    syncMotionPreference();
    media.addEventListener("change", syncMotionPreference);
    window.addEventListener("pointerout", leaveWindow);
    window.addEventListener("blur", resetLook);
    document.addEventListener("visibilitychange", resetLook);
    return () => {
      resetLook();
      media.removeEventListener("change", syncMotionPreference);
      window.removeEventListener("pointermove", trackPointer);
      window.removeEventListener("pointerout", leaveWindow);
      window.removeEventListener("blur", resetLook);
      document.removeEventListener("visibilitychange", resetLook);
    };
  }, [reducedMotion]);

  const greet = () => {
    if (!onGreet) return;
    const now = performance.now();
    if (now - lastGreetingRef.current < GREETING_COOLDOWN_MS) return;
    lastGreetingRef.current = now;
    onGreet();
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`miso-cat miso-cat--${variant}`}
      data-reduced-motion={reducedMotion ? "true" : undefined}
      data-speaking={speaking ? "true" : undefined}
      aria-label="Talk to Miso"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") greet();
      }}
      onFocus={greet}
      onClick={() => onInteract?.()}
    >
      <svg
        className="miso-art"
        viewBox="0 0 320 300"
        width="320"
        height="300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <title>{`Miso, a friendly companion${name && name !== "Miso" ? ` for ${name}` : ""}`}</title>
        <defs>
          <radialGradient id={`${id}-fur`} cx="0.35" cy="0.24" r="0.84">
            <stop stopColor="#FFFDF2" />
            <stop offset="0.44" stopColor="#F6EBD3" />
            <stop offset="0.8" stopColor="#DEC09A" />
            <stop offset="1" stopColor="#B98A62" />
          </radialGradient>
          <radialGradient id={`${id}-face`} cx="0.38" cy="0.28" r="0.8">
            <stop stopColor="#FFFEF5" />
            <stop offset="0.56" stopColor="#FBF1DD" />
            <stop offset="0.85" stopColor="#EACFA8" />
            <stop offset="1" stopColor="#D5AD80" />
          </radialGradient>
          <linearGradient
            id={`${id}-caramel`}
            x1="0.15"
            y1="0"
            x2="0.85"
            y2="1"
          >
            <stop stopColor="#E7BC83" />
            <stop offset="0.48" stopColor="#CC965F" />
            <stop offset="1" stopColor="#A56E46" />
          </linearGradient>
          <linearGradient id={`${id}-ear`} x1="0" y1="0" x2="0.8" y2="1">
            <stop stopColor="#BD7D69" />
            <stop offset="0.65" stopColor="#E4AF99" />
            <stop offset="1" stopColor="#F8D6B9" />
          </linearGradient>
          <radialGradient id={`${id}-chest`} cx="0.45" cy="0.15" r="0.95">
            <stop stopColor="#FFFEF6" />
            <stop offset="0.66" stopColor="#F9EED9" />
            <stop offset="1" stopColor="#E8CCA5" />
          </radialGradient>
          <radialGradient id={`${id}-eye-white`} cx="0.35" cy="0.3" r="0.8">
            <stop stopColor="#FFFFEF" />
            <stop offset="1" stopColor="#D4DBBA" />
          </radialGradient>
          <radialGradient id={`${id}-iris`} cx="0.5" cy="0.72" r="0.78">
            <stop stopColor="#D2EBA4" />
            <stop offset="0.38" stopColor="#8FB778" />
            <stop offset="0.73" stopColor="#47765C" />
            <stop offset="1" stopColor="#234E43" />
          </radialGradient>
          <radialGradient id={`${id}-blush`}>
            <stop stopColor="#E5AB92" stopOpacity="0.45" />
            <stop offset="1" stopColor="#E5AB92" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-shadow`}>
            <stop stopColor="#6F664E" stopOpacity="0.22" />
            <stop offset="0.6" stopColor="#6F664E" stopOpacity="0.1" />
            <stop offset="1" stopColor="#6F664E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-nose`} x1="0" y1="0" x2="0.6" y2="1">
            <stop stopColor="#BD8475" />
            <stop offset="1" stopColor="#8E5B50" />
          </linearGradient>
          <clipPath id={`${id}-left-eye`}>
            <ellipse cx="124" cy="127" rx="19" ry="22" />
          </clipPath>
          <clipPath id={`${id}-right-eye`}>
            <ellipse cx="196" cy="127" rx="19" ry="22" />
          </clipPath>
        </defs>

        <ellipse
          className="miso-ground"
          cx="164"
          cy="278"
          rx="108"
          ry="13"
          fill={paint("shadow")}
        />

        <g className="miso-tail">
          <path
            d="M213 247C238 264 281 261 286 227C289 210 277 202 266 191C255 180 257 161 268 160C280 159 277 174 287 183C307 200 310 220 301 242C290 273 249 279 218 266Z"
            fill={paint("caramel")}
            stroke="#A97A50"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <path
            d="M268 160C279 159 277 172 284 180C278 186 270 188 262 185C256 174 258 161 268 160Z"
            fill={paint("chest")}
          />
          <path
            d="M281 200C286 198 290 194 291 189M287 220C294 219 300 216 304 212M281 243C289 246 295 244 299 241"
            stroke="#9C663F"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.35"
          />
          <path
            d="M229 261C253 270 281 261 289 247"
            stroke="#F6D9AA"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.6"
          />
        </g>

        <g className="miso-breath">
          <path
            d="M117 170C99 188 92 207 89 224L82 231L88 234L83 244L92 244C87 260 104 272 127 272H194C219 273 235 262 231 247L237 244L230 236L235 232L228 226C225 201 215 182 201 171Z"
            fill={paint("fur")}
            stroke="#B58B60"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <path
            d="M111 213C97 216 95 240 100 253C106 264 121 266 130 260M210 211C222 222 223 241 215 251"
            stroke="#C09A70"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.45"
          />
          <path
            d="M125 184C121 198 115 211 120 226L127 223L125 233L135 229L142 241L152 234L161 244L170 233L182 238L184 227L194 229L190 216L200 218C203 204 197 191 190 182Z"
            fill={paint("chest")}
          />
          <path
            d="M141 207L147 214L155 210M165 219L171 212L178 214"
            stroke="#E1C8A6"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.55"
          />
          <path
            d="M120 226C114 237 113 249 112 260C110 273 119 278 132 277C145 279 151 273 148 262L142 234"
            fill={paint("face")}
          />
          <path
            d="M121 267L121 272M132 268L132 274"
            stroke="#BB956F"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M124 235C123 243 122 249 123 253"
            stroke="#FFFCED"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M179 233C174 245 172 257 175 269C177 277 191 279 202 274C209 270 207 263 204 259L197 234"
            fill={paint("face")}
          />
          <path
            d="M184 267L184 272M195 266L196 271"
            stroke="#BB956F"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.6"
          />
          <g className="miso-paw-wave">
            <path
              d="M206 216C217 214 224 229 228 238C234 248 232 256 224 260C216 265 207 260 203 253L196 237"
              fill={paint("fur")}
            />
            <path
              d="M213 243C217 237 223 240 225 246C228 252 218 256 214 251C212 249 211 247 213 243Z"
              fill="#D5A58B"
              opacity="0.7"
            />
            <ellipse
              cx="209"
              cy="239"
              rx="2.7"
              ry="3.5"
              fill="#D5A58B"
              opacity="0.75"
              transform="rotate(-25 209 239)"
            />
            <ellipse
              cx="216"
              cy="234"
              rx="2.7"
              ry="3.4"
              fill="#D5A58B"
              opacity="0.75"
              transform="rotate(-25 216 234)"
            />
            <ellipse
              cx="223"
              cy="236"
              rx="2.5"
              ry="3.2"
              fill="#D5A58B"
              opacity="0.75"
              transform="rotate(-25 223 236)"
            />
          </g>

          <path
            d="M127 182Q160 198 194 182L195 190Q161 207 126 190Z"
            fill="#63876B"
          />
          <path
            d="M135 188Q160 198 186 189"
            stroke="#9AB28B"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="161" cy="199" r="6" fill="#C69A55" />
          <circle cx="160" cy="198" r="4.5" fill="#F1D89D" />
          <path
            d="M159 196L162 199M162 196L159 199"
            stroke="#B38B4E"
            strokeWidth="1"
            strokeLinecap="round"
          />

          <g className="miso-head">
            <g className="miso-ear miso-ear--left">
              <path
                d="M91 107C82 87 73 48 80 28C83 17 110 34 136 65L127 108Z"
                fill={paint("fur")}
                stroke="#BC966F"
                strokeWidth="1.2"
              />
              <path
                d="M93 88C87 70 84 47 86 36C98 40 115 57 121 73Z"
                fill={paint("ear")}
              />
              <path
                d="M91 62L97 77L101 70L105 83L114 77"
                stroke="#F6E6CC"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M82 31C80 49 84 65 87 72"
                stroke="#FFFBEB"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.8"
              />
            </g>
            <g className="miso-ear miso-ear--right">
              <path
                d="M193 105L184 66C208 36 234 19 239 29C248 48 239 88 230 108Z"
                fill={paint("caramel")}
                stroke="#B18356"
                strokeWidth="1.2"
              />
              <path
                d="M201 73C207 58 225 41 233 37C236 48 231 72 225 89Z"
                fill={paint("ear")}
              />
              <path
                d="M209 78L216 84L220 71L224 78L230 63"
                stroke="#EFD6B2"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M237 33C241 48 237 63 234 71"
                stroke="#F1CEA0"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>

            <path
              d="M108 72C121 64 131 62 141 62L146 54L152 61L161 54L165 61L173 57L176 63C204 62 223 76 235 96C242 108 242 121 243 128L252 135L246 138L253 148L244 150L248 158L238 159C225 183 195 194 161 195C127 194 98 183 83 162L74 162L78 153L67 151L74 141L68 137L78 130C78 102 88 84 108 72Z"
              fill={paint("face")}
              stroke="#C7A078"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M176 64C198 63 223 78 234 98C239 108 241 120 241 129C231 127 222 121 218 113C214 103 207 99 196 97C181 94 174 82 176 64Z"
              fill={paint("caramel")}
              opacity="0.83"
            />
            <path
              d="M123 74C129 81 134 84 140 85L137 67M152 64L157 82L162 64"
              fill="#DEC19A"
              opacity="0.58"
            />
            <path
              d="M91 100C98 85 111 79 122 76M101 94L111 88"
              stroke="#FFFDF2"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M193 72C202 75 208 79 213 84"
              stroke="#F2D2A8"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.8"
            />
            <path
              d="M88 138L97 142L90 145M232 138L224 142L230 145"
              stroke="#D3AC80"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.5"
            />
            <ellipse cx="104" cy="154" rx="24" ry="16" fill={paint("blush")} />
            <ellipse cx="217" cy="154" rx="24" ry="16" fill={paint("blush")} />

            <path
              d="M108 101Q120 94 131 100M187 99Q198 95 209 101"
              stroke="#A7805D"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.65"
            />
            <g className="miso-eye miso-eye--left">
              <ellipse
                cx="124"
                cy="127"
                rx="20"
                ry="23"
                fill="#9B7C59"
                opacity="0.22"
              />
              <ellipse
                cx="124"
                cy="127"
                rx="19"
                ry="22"
                fill={paint("eye-white")}
              />
              <g clipPath={paint("left-eye")}>
                <g className="miso-eye-look">
                  <ellipse
                    cx="126"
                    cy="129"
                    rx="14.5"
                    ry="18.5"
                    fill={paint("iris")}
                    stroke="#44664B"
                    strokeWidth="0.8"
                  />
                  <path
                    d="M115 136L119 134M117 141L121 138M132 141L130 138M137 135L133 133"
                    stroke="#D9E9A7"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <ellipse
                    cx="126"
                    cy="128"
                    rx="5.8"
                    ry="13.5"
                    fill="#183D32"
                  />
                  <ellipse cx="121" cy="120" rx="4.4" ry="5.3" fill="#FFFFF6" />
                  <circle
                    cx="132"
                    cy="135"
                    r="2"
                    fill="#F8FFE6"
                    opacity="0.85"
                  />
                </g>
              </g>
              <path
                d="M105 125C106 112 113 105 124 105C133 105 140 111 143 121"
                stroke="#715943"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
            <g className="miso-eye miso-eye--right">
              <ellipse
                cx="196"
                cy="127"
                rx="20"
                ry="23"
                fill="#9B7C59"
                opacity="0.22"
              />
              <ellipse
                cx="196"
                cy="127"
                rx="19"
                ry="22"
                fill={paint("eye-white")}
              />
              <g clipPath={paint("right-eye")}>
                <g className="miso-eye-look">
                  <ellipse
                    cx="194"
                    cy="129"
                    rx="14.5"
                    ry="18.5"
                    fill={paint("iris")}
                    stroke="#44664B"
                    strokeWidth="0.8"
                  />
                  <path
                    d="M183 136L187 134M185 141L189 138M200 141L198 138M205 135L201 133"
                    stroke="#D9E9A7"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <ellipse
                    cx="194"
                    cy="128"
                    rx="5.8"
                    ry="13.5"
                    fill="#183D32"
                  />
                  <ellipse cx="189" cy="120" rx="4.4" ry="5.3" fill="#FFFFF6" />
                  <circle
                    cx="200"
                    cy="135"
                    r="2"
                    fill="#F8FFE6"
                    opacity="0.85"
                  />
                </g>
              </g>
              <path
                d="M177 121C180 110 187 105 196 105C207 105 214 113 215 125"
                stroke="#715943"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>

            <ellipse
              cx="147"
              cy="161"
              rx="18"
              ry="12"
              fill="#FFF9EA"
              opacity="0.9"
            />
            <ellipse
              cx="174"
              cy="161"
              rx="18"
              ry="12"
              fill="#FFF9EA"
              opacity="0.9"
            />
            <g className="miso-mouth-open">
              <path
                d="M152 166Q160 163 168 166C168 181 152 181 152 166Z"
                fill="#795147"
              />
              <ellipse cx="160" cy="174" rx="5" ry="3" fill="#D69C8A" />
            </g>
            <path
              d="M152 149Q160 145 168 149Q169 152 161 157Q158 158 152 152Q150 150 152 149Z"
              fill={paint("nose")}
            />
            <path
              d="M155 150Q159 148 163 150"
              stroke="#E4B5A1"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M160 157V162M160 162C157 168 148 169 145 164M160 162C163 168 172 169 175 164"
              stroke="#86604C"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M151 178Q160 181 169 178"
              stroke="#DEC6A6"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <g
              stroke="#AA8E6C"
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.66"
            >
              <path d="M120 157Q97 151 77 152M120 163Q93 161 72 166M121 169Q101 171 86 178" />
              <path d="M200 157Q223 151 243 152M200 163Q227 161 248 166M199 169Q219 171 234 178" />
            </g>
            <g fill="#B49A79" opacity="0.6">
              <circle cx="137" cy="158" r="1" />
              <circle cx="140" cy="164" r="1" />
              <circle cx="182" cy="158" r="1" />
              <circle cx="179" cy="164" r="1" />
            </g>
            <path
              d="M107 176L114 181L121 179M201 180L208 178L213 173"
              stroke="#FFFAEA"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.85"
            />
          </g>
        </g>
      </svg>
    </button>
  );
}

export default MisoCat;
