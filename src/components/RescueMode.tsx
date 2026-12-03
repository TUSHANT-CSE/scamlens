import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Leaf,
  Phone,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  CARD_RULES,
  CARD_TITLE,
  RESCUE_PHASES,
  cardText,
  type Text,
} from "../lib/rescue";
import { store, stored } from "../lib";
import "./rescue-mode.css";

type Props = {
  name: string;
  reducedMotion: boolean;
  notify: (text: string) => void;
};

const pick = (value: Text, language: Language) => value[language];
type Language = "en" | "hi";

/** The card is a shareable artefact, so it always uses the light paper palette. */
const CARD = {
  paper: "#f7f3e8",
  ink: "#22301f",
  sage: "#4f6b4a",
  soft: "#8a9b7c",
  rule: "#d8e0ca",
  band: "#e6ecd9",
};

function wrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

function drawCard(
  canvas: HTMLCanvasElement,
  language: Language,
  name: string,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = 1080;
  const height = 1350;
  const margin = 92;
  const content = width - margin * 2;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = CARD.paper;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = CARD.rule;
  ctx.lineWidth = 3;
  ctx.strokeRect(margin / 2, margin / 2, width - margin, height - margin);

  ctx.textBaseline = "top";
  ctx.fillStyle = CARD.soft;
  ctx.font = `600 26px Manrope, system-ui, sans-serif`;
  ctx.fillText(
    language === "hi" ? "एक छोटा सी रुककर सोचें" : "A LITTLE PAUSE",
    margin,
    margin,
  );

  let y = margin + 62;
  ctx.fillStyle = CARD.ink;
  ctx.font = `800 62px Manrope, system-ui, sans-serif`;
  for (const line of wrapped(ctx, pick(CARD_TITLE, language), content)) {
    ctx.fillText(line, margin, y);
    y += 76;
  }
  y += 10;
  ctx.strokeStyle = CARD.rule;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(width - margin, y);
  ctx.stroke();
  y += 44;

  ctx.font = `500 36px Manrope, system-ui, sans-serif`;
  CARD_RULES.forEach((rule, index) => {
    const body = pick(rule, language);
    ctx.fillStyle = CARD.sage;
    ctx.font = `800 36px Manrope, system-ui, sans-serif`;
    ctx.fillText(String(index + 1), margin, y);
    ctx.font = `500 36px Manrope, system-ui, sans-serif`;
    ctx.fillStyle = CARD.ink;
    const lines = wrapped(ctx, body, content - 64);
    lines.forEach((line, i) => {
      ctx.fillText(line, margin + 64, y + i * 50);
    });
    y += lines.length * 50 + 34;
  });

  const bandTop = height - margin - 210;
  ctx.fillStyle = CARD.band;
  ctx.beginPath();
  ctx.roundRect(margin, bandTop, content, 170, 26);
  ctx.fill();
  ctx.fillStyle = CARD.sage;
  ctx.font = `700 40px Manrope, system-ui, sans-serif`;
  ctx.fillText("1930 · cybercrime.gov.in", margin + 34, bandTop + 38);
  ctx.fillStyle = CARD.ink;
  ctx.font = `500 30px Manrope, system-ui, sans-serif`;
  const note =
    language === "hi"
      ? "पहले रुकें, खुद नंबर से वेरिफ़ाई करें। कोई भी OTP या PIN किसी के साथ साझा न करें।"
      : "Pause first, verify on a number you already have, and never share an OTP or PIN.";
  wrapped(ctx, note, content - 68).forEach((line, i) => {
    ctx.fillText(line, margin + 34, bandTop + 96 + i * 40);
  });

  if (name.trim()) {
    ctx.fillStyle = CARD.soft;
    ctx.font = `500 28px Manrope, system-ui, sans-serif`;
    ctx.fillText(
      language === "hi" ? `— ${name.trim()}` : `— with love, ${name.trim()}`,
      margin,
      height - margin - 60,
    );
  }
}

export default function RescueMode({ name, reducedMotion, notify }: Props) {
  const [language, setLanguage] = useState<Language>(() =>
    stored<Language>("scamlens-rescue-lang", "en") === "hi" ? "hi" : "en",
  );
  const [done, setDone] = useState<string[]>(() =>
    stored<string[]>("scamlens-rescue-done", []),
  );
  const [refs, setRefs] = useState(() =>
    stored<{ portal: string; bank: string }>("scamlens-rescue-refs", {
      portal: "",
      bank: "",
    }),
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const total = RESCUE_PHASES.reduce((n, phase) => n + phase.steps.length, 0);
  const remaining = total - done.length;

  useEffect(() => {
    title.current?.focus();
  }, []);

  useEffect(() => {
    store("scamlens-rescue-lang", language);
  }, [language]);
  useEffect(() => {
    store("scamlens-rescue-done", done);
  }, [done]);

  const paint = useCallback(() => {
    const node = canvas.current;
    if (!node) return;
    // Font metrics differ before the webfont arrives, so wait once per paint.
    const render = () => drawCard(node, language, name);
    if (document.fonts?.status === "loaded") render();
    else document.fonts?.ready.then(render).catch(render);
  }, [language, name]);

  useEffect(paint, [paint]);

  const save = () => {
    const node = canvas.current;
    if (!node) return;
    drawCard(node, language, name);
    node.toBlob((blob) => {
      if (!blob) {
        notify("The card image could not be made. Copy the text instead.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `scamlens-family-card-${language}.png`;
      link.click();
      URL.revokeObjectURL(url);
      notify("Card saved. Send it to the people you worry about.");
    }, "image/png");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cardText(language, name));
      notify(language === "hi" ? "कार्ड का टेक्स्ट कॉपी हुआ।" : "Card text copied.");
    } catch {
      notify(
        language === "hi"
          ? "इस ब्राउज़र में कॉपी उपलब्ध नहीं है।"
          : "Copy is unavailable in this browser.",
      );
    }
  };

  const toggle = (id: string) =>
    setDone((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  return (
    <div className={`rescue rescue-${language}`}>
      <header className="rescue-head">
        <span className="rescue-mark">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h2 tabIndex={-1} ref={title} className="rescue-title">
            {language === "hi" ? "अब क्या करें" : "What to do now"}
          </h2>
          <p>
            {language === "hi"
              ? "पैसे चले गए हैं या OTP/PIN शेयर हो गया? घबराएं नहीं — यह सूची क्रम में है। एक-एक करें।"
              : "Money sent, or an OTP shared? Work down this list in order. One step at a time."}
          </p>
        </div>
        <div className="rescue-langs" role="group" aria-label="Language">
          {(["en", "hi"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={language === value}
              className={language === value ? "active" : ""}
              onClick={() => setLanguage(value)}
            >
              {value === "en" ? "English" : "हिन्दी"}
            </button>
          ))}
        </div>
      </header>

      <p className="rescue-progress" role="status">
        {language === "hi"
          ? `${done.length} पूरे, ${remaining} बाकी`
          : `${done.length} of ${total} done · ${remaining} to go`}
        {done.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDone([]);
              notify(
                language === "hi" ? "सूची फिर से शुरू हुई।" : "Checklist restarted.",
              );
            }}
          >
            {language === "hi" ? "फिर से शुरू करें" : "Start over"}
          </button>
        )}
      </p>

      {RESCUE_PHASES.map((phase) => (
        <section className="rescue-phase" key={phase.id}>
          <h3>
            <span>{pick(phase.when, language)}</span>
            <small>{pick(phase.window, language)}</small>
          </h3>
          <ol>
            {phase.steps.map((step) => (
              <li
                className={done.includes(step.id) ? "done" : ""}
                key={step.id}
              >
                <button type="button" onClick={() => toggle(step.id)}>
                  <span className="rescue-box" aria-hidden="true">
                    <Check size={14} />
                  </span>
                  <span>
                    <strong>{pick(step.label, language)}</strong>
                    <small>{pick(step.note, language)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <section className="rescue-refs">
        <h3>
          <Phone size={15} />
          {language === "hi"
            ? "अपने रेफरेंस नंबर यहाँ लिखें"
            : "Write your reference numbers here"}
        </h3>
        <label>
          {language === "hi"
            ? "साइबर शिकायत रेफरेंस"
            : "Cybercrime complaint reference"}
          <input
            value={refs.portal}
            maxLength={40}
            onChange={(event) => {
              const portal = event.target.value;
              setRefs({ ...refs, portal });
              store("scamlens-rescue-refs", { ...refs, portal });
            }}
            placeholder={
              language === "hi"
                ? "जो नंबर पोर्टल ने दिया"
                : "The number the portal gave you"
            }
          />
        </label>
        <label>
          {language === "hi" ? "बैंक ग्रीवांस रेफरेंस" : "Bank grievance reference"}
          <input
            value={refs.bank}
            maxLength={40}
            onChange={(event) => {
              const bank = event.target.value;
              setRefs({ ...refs, bank });
              store("scamlens-rescue-refs", { ...refs, bank });
            }}
            placeholder={
              language === "hi"
                ? "बैंक ने दिया नंबर"
                : "The reference your bank quoted"
            }
          />
        </label>
        <p className="micro">
          {language === "hi"
            ? "ये नंबर केवल इस डिवाइस पर रहते हैं। कुछ भी कहीं नहीं भेजा जाता।"
            : "These stay on this device. Nothing here is sent anywhere."}
        </p>
      </section>

      <section className="rescue-card">
        <div className="rescue-card-copy">
          <h3>
            <Leaf size={15} />
            {language === "hi"
              ? "परिवार के लिए चेतावनी कार्ड"
              : "Family warning card"}
          </h3>
          <p>
            {language === "hi"
              ? "चार नियम, एक तस्वीर में। WhatsApp पर भेजने लायक। इसमें आपका नाम के अलावा कुछ निजी नहीं होता।"
              : "Four rules in one picture, sized for WhatsApp. It holds nothing private except your first name."}
          </p>
          <div className="rescue-card-actions">
            <button className="button primary" onClick={save}>
              <Download size={16} />
              {language === "hi" ? "कार्ड सेव करें" : "Save card image"}
            </button>
            <button className="button secondary" onClick={() => void copy()}>
              <Copy size={16} />
              {language === "hi" ? "टेक्स्ट कॉपी करें" : "Copy as text"}
            </button>
          </div>
          <p className="rescue-honest">
            <TriangleAlert size={15} />
            {language === "hi"
              ? "यह सूची मार्गदर्शन है, कानूनी या बैंकिंग सलाह नहीं। आधिकारिक चैनल ही भरोसे के हैं।"
              : "This is guidance, not legal or banking advice. The official channels are the ones to trust."}
          </p>
        </div>
        <canvas
          ref={canvas}
          className={`rescue-preview ${reducedMotion ? "" : "rescue-preview--live"}`}
          width={1080}
          height={1350}
          role="img"
          aria-label={cardText(language, name)}
        />
      </section>
    </div>
  );
}
