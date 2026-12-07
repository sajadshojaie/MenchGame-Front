import { useEffect, useMemo, useState } from "react";
import { Bot, Dices, Link2, Users } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { GameMode, PlayerCount, SeatSetup } from "@/types/game";
import {
  DEFAULT_TOKEN_COUNT,
  buildLayout,
  seatChoices,
  seatOrder,
} from "@/utils/boardGeometry";
import { faDigits, PLAYER_THEMES, themeFor } from "@/utils/palette";
import { LudoBoard } from "@/components/LudoBoard";
import { SnakesBoard } from "@/components/SnakesBoard";
import { GameModePicker } from "@/components/GameModePicker";

interface LobbyProps {
  initialRoom?: string;
  busy?: boolean;
  error?: string | null;
  onDismissError?: () => void;
  onLocal: (
    count: PlayerCount,
    seats: SeatSetup[],
    name: string,
    gameMode: GameMode,
  ) => void;
  onCreate: (count: PlayerCount, name: string, gameMode: GameMode) => void;
  onJoin: (code: string, name: string) => void;
}

const COUNTS: PlayerCount[] = [2, 3, 4, 5, 6];
const NAME_KEY = "manch-name";
const COLOR_KEY = "manch-color";
const LOBBY_STEPS = ["بازی", "روش بازی", "تنظیمات"] as const;
type LobbyStep = 1 | 2 | 3;

export function Lobby({
  initialRoom = "",
  busy,
  error,
  onDismissError,
  onLocal,
  onCreate,
  onJoin,
}: LobbyProps) {
  const [count, setCount] = useState<PlayerCount>(4);
  const [step, setStep] = useState<LobbyStep>(initialRoom ? 3 : 1);
  const [gameMode, setGameMode] = useState<GameMode>("ludo");
  const [name, setName] = useState("");
  const [mySeat, setMySeat] = useState(0);

  useEffect(() => {
    const saved = window.localStorage.getItem(NAME_KEY);
    if (saved) setName(saved.slice(0, 18));
    const color = Number(window.localStorage.getItem(COLOR_KEY));
    if (Number.isInteger(color) && color >= 0 && color < 6) setMySeat(color);
  }, []);

  function chooseColor(seat: number) {
    setMySeat(seat);
    window.localStorage.setItem(COLOR_KEY, String(seat));
  }

  function rememberName(value: string) {
    const next = value.slice(0, 18);
    const trimmed = next.trim();
    setName(next);
    if (trimmed) window.localStorage.setItem(NAME_KEY, trimmed);
    else window.localStorage.removeItem(NAME_KEY);
  }
  const [code, setCode] = useState(initialRoom);
  const [panel, setPanel] = useState<"offline" | "online">("online");
  const [onlineMode, setOnlineMode] = useState<"create" | "join">(
    initialRoom ? "join" : "create",
  );
  const [seats, setSeats] = useState<SeatSetup[]>(() =>
    ["شما", "رویا", "کیان", "سارا", "نیما", "لاله"].map((label, index) => ({
      name: label,
      kind: index === 0 ? "human" : "bot",
    })),
  );

  const joinWide = panel === "online" && onlineMode === "join";
  const choices = seatChoices(joinWide ? 6 : count);
  const activeSeat = choices.includes(mySeat) ? mySeat : choices[0];
  const plan = useMemo(() => seatOrder(count, activeSeat), [count, activeSeat]);
  const layout = useMemo(() => buildLayout(count), [count]);
  const previewTokens = useMemo(
    () =>
      plan.flatMap((seat) =>
        Array.from(
          { length: gameMode === "snakes" ? 1 : DEFAULT_TOKEN_COUNT },
          (_, index) => ({
            id: `preview-${seat}-${index}`,
            playerId: PLAYER_THEMES[seat].id,
            seat,
            index,
            progress: -1,
          }),
        ),
      ),
    [plan, gameMode],
  );
  const previewPlayers = plan.map((seat, index) => {
    const theme = PLAYER_THEMES[seat];
    return {
      id: theme.id,
      name:
        index === 0
          ? name.trim() || "شما"
          : seats[index]?.kind === "human"
            ? seats[index].name || `بازیکن ${index + 1}`
            : seats[index]?.name || theme.label,
      seat,
      kind: index === 0 ? ("human" as const) : (seats[index]?.kind ?? "bot"),
      peerId: null,
      connected: true,
    };
  });

  const trimmed = name.trim();
  const preview =
    gameMode === "snakes" ? (
      <SnakesBoard
        tokens={previewTokens}
        players={previewPlayers}
        currentSeat={activeSeat}
        legalTokenIds={[]}
        lastMove={null}
      />
    ) : (
      <LudoBoard
        layout={layout}
        tokens={previewTokens}
        players={previewPlayers}
        currentSeat={activeSeat}
        legalTokenIds={[]}
        lastMove={null}
      />
    );

  return (
    <div className="lobby-page flex min-h-dvh w-full items-center justify-center gap-10 px-4 py-6 lg:items-stretch lg:justify-start lg:gap-0 lg:px-0 lg:py-0">
      <div className="lobby-stage hidden min-w-0 flex-1 lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-8">
        <div className="w-full max-w-[760px]">
          <div className="lobby-stage-heading mb-4 flex items-center justify-between gap-4 px-2">
            <div className="flex items-center gap-3">
              <span className="lobby-stage-icon grid h-11 w-11 place-items-center rounded-2xl">
                <Dices size={21} />
              </span>
              <div>
                <p className="text-sm font-extrabold">میز بازی</p>
                <p className="mt-0.5 text-xs opacity-70">
                  پیش‌نمایش {gameMode === "snakes" ? "مار و پله" : "منچ"}
                </p>
              </div>
            </div>
            <span className="lobby-preview-tag rounded-full px-3 py-1.5 text-xs font-bold">
              {faDigits(count)} بازیکن
            </span>
          </div>
          <div className="lobby-table">{preview}</div>
          <div className="lobby-stage-footer mt-4 flex items-center justify-between px-2 text-xs">
            <span className="flex items-center gap-1.5">
              {plan.map((seat) => (
                <span
                  key={seat}
                  className="h-2.5 w-2.5 rounded-full ring-2 ring-white/15"
                  style={{ backgroundColor: themeFor(seat).hex }}
                />
              ))}
            </span>
          </div>
        </div>
      </div>

      <section className="lobby-card relative w-full max-w-[440px] overflow-hidden rounded-[2rem] p-5 shadow-[0_24px_60px_rgba(18,48,78,0.14)] ring-1 ring-white lg:h-dvh lg:min-h-0 lg:w-[460px] lg:max-w-[460px] lg:shrink-0 lg:overflow-y-auto lg:rounded-l-none lg:rounded-r-[2rem] lg:px-7 lg:py-8 lg:shadow-[12px_0_48px_rgba(18,48,78,0.12)]">
        <div className="pointer-events-none absolute -left-8 -top-10 h-28 w-28 rounded-full bg-[#ffe08a]/70 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 -right-6 h-24 w-24 rounded-full bg-[#7ec8f0]/60 blur-2xl lg:bottom-4" />
        <div className="lobby-brand relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="lobby-brand-mark grid h-12 w-12 shrink-0 place-items-center rounded-2xl">
              <Dices size={23} />
            </span>
            <div>
              <p className="text-[11px] font-bold tracking-wide opacity-70">
                یه بازی خوب، باهم
              </p>
              <h1 className="mt-0.5 font-display text-3xl leading-tight">
                {gameMode === "snakes" ? "مار و پله" : "منچ بازی"}
              </h1>
            </div>
          </div>
          <ThemeToggle />
        </div>
        <ol className="lobby-step-progress" aria-label="مراحل شروع بازی">
          {LOBBY_STEPS.map((label, index) => {
            const number = (index + 1) as LobbyStep;
            const complete = Boolean(initialRoom) || step > number;
            return (
              <li
                key={label}
                className={`lobby-step-item ${step === number ? "is-current" : ""} ${complete ? "is-complete" : ""}`}
                aria-current={step === number ? "step" : undefined}
              >
                <span className="lobby-step-number">{faDigits(number)}</span>
                <span className="lobby-step-label">{label}</span>
              </li>
            );
          })}
        </ol>

        <header className="lobby-step-heading">
          <span className="lobby-step-count">
            مرحلهٔ {faDigits(step)} از {faDigits(3)}
          </span>
          <h2 id="lobby-step-title">
            {step === 1 ? "چه بازی‌ای انجام می‌دهیم؟" : null}
            {step === 2 ? "چطور بازی می‌کنید؟" : null}
            {step === 3
              ? panel === "offline"
                ? "آماده‌سازی بازی"
                : "تنظیم بازی آنلاین"
              : null}
          </h2>
          <p>
            {step === 1 ? "اول بازی مورد علاقه‌ات را انتخاب کن." : null}
            {step === 2 ? "بازی با دوستان یا دورهمی آفلاین را انتخاب کن." : null}
            {step === 3
              ? panel === "offline"
                ? "اسم، رنگ و بازیکن‌های میز را مشخص کن."
                : "نامت را وارد کن و اتاق بساز یا با کد وارد شو."
              : null}
          </p>
        </header>

        {step === 1 ? (
          <div className="lobby-step-content" aria-labelledby="lobby-step-title">
            <GameModePicker value={gameMode} disabled={busy} onChange={setGameMode} />
            <button
              type="button"
              className="btn-primary lobby-start-button mt-5 w-full"
              onClick={() => setStep(2)}
            >
              ادامه به انتخاب روش بازی
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="lobby-step-content">
            <div className="lobby-play-options" role="group" aria-label="روش بازی">
              <button
                type="button"
                className={`lobby-play-choice ${panel === "online" ? "is-selected" : ""}`}
                aria-pressed={panel === "online"}
                onClick={() => setPanel("online")}
              >
                <Link2 size={24} />
                <span>آنلاین</span>
                <small>ساخت اتاق یا ورود با کد</small>
              </button>
              <button
                type="button"
                className={`lobby-play-choice ${panel === "offline" ? "is-selected" : ""}`}
                aria-pressed={panel === "offline"}
                onClick={() => setPanel("offline")}
              >
                <Dices size={24} />
                <span>آفلاین</span>
                <small>بازی دورهمی روی همین دستگاه</small>
              </button>
            </div>
            <div className="lobby-step-actions">
              <button
                type="button"
                className="lobby-back-button"
                onClick={() => setStep(1)}
              >
                مرحلهٔ قبل
              </button>
              <button
                type="button"
                className="btn-primary lobby-start-button"
                onClick={() => setStep(3)}
              >
                ادامه به تنظیمات
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="lobby-step-content">
            {joinWide ? (
              <p className="lobby-host-note mt-3 rounded-xl px-3 py-2 text-xs leading-5">
                نوع بازی این اتاق را میزبان انتخاب کرده است.
              </p>
            ) : null}

            <input
              className="field lobby-name-field mt-4"
              maxLength={18}
              value={name}
              placeholder="نام شما"
              aria-label="نام شما"
              onChange={(event) => rememberName(event.target.value)}
            />

            {panel === "offline" ? (
              <>
                <div className="lobby-subsection mt-4">
                  <p className="mb-2 text-xs font-bold">رنگ مهره شما</p>
                  <div className="flex flex-wrap gap-2">
                    {choices.map((seat) => {
                      const theme = themeFor(seat);
                      const on = seat === activeSeat;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          className={`lobby-seat-color h-9 w-9 rounded-full ${on ? "ring-2 ring-[#14324f] ring-offset-2" : ""}`}
                          style={{ background: theme.hex }}
                          aria-label={theme.label}
                          aria-pressed={on}
                          onClick={() => chooseColor(seat)}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="lobby-choice-section mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold">چند نفر بازی می‌کنید؟</p>
                    <span className="text-[11px] opacity-60">۲ تا ۶ نفر</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {COUNTS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`count-btn ${count === value ? "count-on" : ""}`}
                        onClick={() => setCount(value)}
                      >
                        {faDigits(value)}
                      </button>
                    ))}
                  </div>
                </div>
                <ul className="mt-3 space-y-2">
                  {plan.map((boardSeat, index) => {
                    const seat = seats[index];
                    const theme = themeFor(boardSeat);
                    return (
                      <li
                        key={theme.id}
                        className="lobby-player-row flex items-center gap-2 rounded-2xl px-2 py-1"
                      >
                        <span
                          className="h-7 w-7 shrink-0 rounded-full"
                          style={{ background: theme.hex }}
                        />
                        <input
                          className="field !border-transparent !bg-transparent !py-1.5"
                          value={index === 0 ? trimmed || "شما" : seat.name}
                          disabled={index === 0}
                          maxLength={18}
                          aria-label={theme.label}
                          onChange={(event) =>
                            setSeats((prev) =>
                              prev.map((item, i) =>
                                i === index
                                  ? { ...item, name: event.target.value }
                                  : item,
                              ),
                            )
                          }
                        />
                        {index === 0 ? null : (
                          <button
                            type="button"
                            className="lobby-player-type shrink-0 rounded-full px-3 py-1.5 text-xs font-bold"
                            data-kind={seat.kind}
                            onClick={() =>
                              setSeats((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? {
                                        ...item,
                                        kind: item.kind === "bot" ? "human" : "bot",
                                      }
                                    : item,
                                ),
                              )
                            }
                          >
                            {seat.kind === "bot" ? (
                              <span className="inline-flex items-center gap-1">
                                <Bot size={13} /> ربات
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Users size={13} /> بازیکن
                              </span>
                            )}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <>
                <div
                  className="lobby-tabs mt-4 flex gap-1.5 rounded-2xl bg-[#eaf2f7] p-1.5"
                  role="tablist"
                  aria-label="روش بازی آنلاین"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={onlineMode === "create"}
                    className={`seg rounded-xl py-2 text-sm font-bold ${onlineMode === "create" ? "seg-on" : ""}`}
                    onClick={() => setOnlineMode("create")}
                  >
                    ساخت اتاق
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={onlineMode === "join"}
                    className={`seg rounded-xl py-2 text-sm font-bold ${onlineMode === "join" ? "seg-on" : ""}`}
                    onClick={() => setOnlineMode("join")}
                  >
                    ورود با کد
                  </button>
                </div>
                {onlineMode === "create" ? (
                  <>
                    <div className="lobby-choice-section mt-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-bold">تعداد بازیکن‌ها</p>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {COUNTS.map((value) => (
                          <button
                            key={value}
                            type="button"
                            className={`count-btn ${count === value ? "count-on" : ""}`}
                            onClick={() => setCount(value)}
                          >
                            {faDigits(value)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <input
                      className="field lobby-code-field mt-4 text-center tracking-[0.28em] uppercase"
                      value={code}
                      maxLength={8}
                      placeholder="کد اتاق"
                      aria-label="کد اتاق"
                      onChange={(event) => setCode(event.target.value.toUpperCase())}
                    />
                  </>
                )}
              </>
            )}

            <div className="lobby-step-actions">
              <button
                type="button"
                className="lobby-back-button"
                onClick={() => setStep(2)}
              >
                مرحلهٔ قبل
              </button>
              {panel === "offline" ? (
                <button
                  type="button"
                  className="btn-primary lobby-start-button"
                  disabled={busy || !trimmed}
                  onClick={() =>
                    onLocal(
                      count,
                      plan.map((boardSeat, index) => ({
                        name: index === 0 ? trimmed : seats[index]?.name || "",
                        kind: index === 0 ? "human" : (seats[index]?.kind ?? "bot"),
                        seat: boardSeat,
                      })),
                      trimmed,
                      gameMode,
                    )
                  }
                >
                  شروع بازی
                </button>
              ) : onlineMode === "create" ? (
                <button
                  type="button"
                  className="btn-primary lobby-start-button"
                  disabled={busy || !trimmed}
                  onClick={() => onCreate(count, trimmed, gameMode)}
                >
                  ساخت اتاق
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary lobby-start-button"
                  disabled={busy || !trimmed || code.trim().length < 4}
                  onClick={() => onJoin(code, trimmed)}
                >
                  ورود به اتاق
                </button>
              )}
            </div>

            {error ? (
              <button
                type="button"
                className="mt-4 w-full rounded-2xl bg-rose-500/15 px-3 py-2 text-right text-sm text-rose-800"
                onClick={onDismissError}
              >
                {error}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="lobby-mobile-preview mx-auto mt-6 w-full max-w-sm lg:hidden">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-bold">صفحهٔ بازی</span>
            <span className="text-[11px] opacity-60">
              {gameMode === "snakes" ? "مار و پله" : `${faDigits(count)} نفره`}
            </span>
          </div>
          <div className="lobby-table">{preview}</div>
        </div>
      </section>
    </div>
  );
}
