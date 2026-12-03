import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { FormControl } from '@angular/forms';

// Web Speech API is not in lib.dom.d.ts, so declare the minimal surface we use.
interface SpeechRecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone permission denied',
  'service-not-allowed': 'Microphone permission denied',
  'no-speech': 'No speech detected, try again',
  'audio-capture': 'No microphone found',
  network: 'Speech service unreachable',
};

const MAX_NETWORK_RETRIES = 3;

function speechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const w = window as unknown as Record<string, SpeechRecognitionCtor | undefined>;
  return w['SpeechRecognition'] ?? w['webkitSpeechRecognition'] ?? null;
}

/** Mic button that dictates speech into a text form control (Chrome/Edge only; hidden elsewhere). */
@Component({
  selector: 'app-voice-input',
  host: { '[class.supported]': 'supported' },
  template: `
    @if (supported) {
      <button
        type="button"
        class="mic"
        [class.listening]="listening()"
        [attr.aria-pressed]="listening()"
        [attr.aria-label]="(listening() ? 'Stop dictation for ' : 'Dictate ') + label()"
        [title]="listening() ? 'Stop dictation' : 'Dictate'"
        [disabled]="control().disabled"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"
          />
        </svg>
      </button>
      @if (error(); as message) {
        <small class="error voice-error" role="alert">{{ message }}</small>
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .mic {
      display: grid;
      place-items: center;
      padding: 0 0.65rem;
      border: 1px solid #cbd5e1;
      border-left: 0;
      border-radius: 0 7px 7px 0;
      background: var(--surface-alt, #f1f5f9);
      color: var(--primary-dark);
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid var(--primary);
        outline-offset: -2px;
      }
      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }
    .listening {
      background: var(--danger, #b91c1c);
      border-color: var(--danger, #b91c1c);
      color: #fff;
    }
    .voice-error {
      grid-column: 1 / -1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoiceInput {
  readonly control = input.required<FormControl<string>>();
  readonly label = input.required<string>();
  readonly lang = input('en-IN');
  readonly maxLength = input<number | null>(null);
  /** Keep listening through pauses until the user stops or `maxMinutes` elapses. */
  readonly continuous = input(false);
  readonly maxMinutes = input(10);

  private readonly ctor = speechRecognitionCtor();
  protected readonly supported = this.ctor !== null;
  protected readonly listening = signal(false);
  protected readonly error = signal<string | null>(null);

  private recognition: SpeechRecognitionLike | null = null;
  private stopRequested = false;
  private deadline = 0;
  private networkRetries = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private restartTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopRequested = true;
      clearTimeout(this.timer);
      clearTimeout(this.restartTimer);
      this.recognition?.abort();
    });
  }

  protected toggle(): void {
    if (this.listening()) {
      this.stop();
    } else {
      this.start();
    }
  }

  private start(): void {
    this.error.set(null);
    this.stopRequested = false;
    this.networkRetries = 0;
    this.listening.set(true);
    if (this.continuous()) {
      const ms = this.maxMinutes() * 60_000;
      this.deadline = Date.now() + ms;
      this.timer = setTimeout(() => this.stop(), ms);
    }
    this.startSession();
  }

  private stop(): void {
    this.stopRequested = true;
    if (this.recognition) {
      this.recognition.stop();
    } else {
      this.finish();
    }
  }

  private finish(): void {
    clearTimeout(this.timer);
    clearTimeout(this.restartTimer);
    this.listening.set(false);
    this.control().markAsTouched();
  }

  /** Browsers end a recognition session on silence, so continuous mode chains new sessions. */
  private startSession(): void {
    if (!this.ctor) {
      return;
    }
    const control = this.control();
    const base = control.value.trim();
    const max = this.maxLength();
    const continuous = this.continuous();

    const rec = new this.ctor();
    rec.lang = this.lang();
    rec.interimResults = true;
    rec.continuous = continuous;

    rec.onresult = (event) => {
      // Chrome/Edge don't always put a space between results, so trim and join each one.
      const spoken = Array.from(event.results, (r) => r[0].transcript.trim())
        .filter((t) => t !== '')
        .join(' ');
      const text = base ? `${base} ${spoken}` : spoken;
      control.setValue(max ? text.slice(0, max) : text);
      control.markAsDirty();
      this.networkRetries = 0;
    };
    rec.onerror = (event) => {
      if (event.error === 'aborted' || (continuous && event.error === 'no-speech')) {
        return;
      }
      // Chrome's speech server drops long sessions (~60s) with a 'network' error; reconnect instead of failing.
      if (continuous && event.error === 'network' && this.networkRetries < MAX_NETWORK_RETRIES) {
        this.networkRetries++;
        return;
      }
      this.stopRequested = true;
      this.error.set(ERROR_MESSAGES[event.error] ?? 'Dictation failed');
    };
    rec.onend = () => {
      this.recognition = null;
      if (continuous && !this.stopRequested && Date.now() < this.deadline) {
        this.restartTimer = setTimeout(() => this.startSession(), 250 * (this.networkRetries + 1));
        return;
      }
      this.finish();
    };

    this.recognition = rec;
    rec.start();
  }
}
