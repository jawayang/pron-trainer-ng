import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';

import { Analyzer } from './analyzer/analyzer';
import { DictService } from './services/dict.service';
import { SpeechService, VOICES } from './services/speech.service';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Analyzer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly dict = inject(DictService);
  protected readonly speech = inject(SpeechService);
  protected readonly theme = inject(ThemeService);

  protected readonly voices = VOICES;
  protected readonly showConfig = signal(false);

  ngOnInit(): void {
    this.dict.loadCmudict();
  }

  protected setWorker(value: string): void {
    this.speech.setConfig({ worker: value });
  }

  protected setVoice(value: string): void {
    this.speech.setConfig({ voice: value });
  }
}
