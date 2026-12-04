import { ApiService, mensajeApi } from '../../services/api.service';
import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminSidebarComponent } from '../../components/admin-sidebar/admin-sidebar.component';
import { StorageService } from '../../services/storage.service';
import { VoiceAiService } from '../../services/voice-ai.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-admin-configuracion',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminSidebarComponent],
  template: `
    <div class="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      <app-admin-sidebar></app-admin-sidebar>

      <main class="flex-1 min-h-0 min-w-0 flex flex-col lg:h-screen overflow-y-auto bg-background custom-scroll">
        
        <!-- Header -->
        <header class="bg-surface border-b border-outline-variant/30 px-4 sm:px-8 py-4 sm:py-5 sticky top-0 z-20 shadow-xs">
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-primary">Arquitectura & Conectividad</span>
            <h1 class="font-display-lg text-2xl font-black text-on-surface mt-0.5">
              Configuración del Sistema e Integración Backend
            </h1>
          </div>
        </header>

        <div class="p-4 sm:p-8 space-y-6 max-w-4xl w-full">
          
          <section class="p-6 rounded-2xl bg-surface border border-outline-variant/40 space-y-4">
            <h2 class="font-headline-md text-lg font-bold">Conexión con Chifa Wok</h2>
            <p class="text-sm text-on-surface-variant">{{ api.activa
              ? 'La carta, las cuentas y los pedidos se guardan en PostgreSQL.'
              : 'Estás usando la demostración. Los datos se guardan en este navegador.' }}</p>
            <button *ngIf="api.activa" type="button" (click)="testConectividad()" [disabled]="isTesting()"
              class="rounded-lg bg-primary px-4 py-2.5 text-white text-sm font-bold disabled:opacity-50">
              {{ isTesting() ? 'Comprobando…' : 'Comprobar API y base de datos' }}
            </button>
            <p *ngIf="resultadoTest()" role="status" class="text-sm font-semibold" [ngClass]="resultadoExito() ? 'text-emerald-700' : 'text-red-800'">{{ resultadoTest() }}</p>
          </section>

          <!-- Web Speech API Browser Status -->
          <div class="p-6 rounded-2xl bg-surface border border-outline-variant/40 shadow-xs space-y-4">
            <h2 class="font-headline-md text-base font-bold text-on-surface">Estado de la Web Speech API en este Navegador</h2>
            
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div class="p-3.5 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <div class="flex justify-between items-center">
                  <span class="font-bold text-on-surface">SpeechRecognition (STT)</span>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold" [ngClass]="voice.isBrowserSupported() ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'">
                    {{ voice.isBrowserSupported() ? '✓ Soportado' : '✗ No disponible' }}
                  </span>
                </div>
                <p class="text-[11px] text-on-surface-variant">Configurado para dialecto peruano <code>es-PE</code>.</p>
              </div>

              <div class="p-3.5 rounded-xl bg-surface-container-low border border-surface-container space-y-1">
                <div class="flex justify-between items-center">
                  <span class="font-bold text-on-surface">SpeechSynthesis (TTS)</span>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold" [ngClass]="ttsSoportado ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'">
                    {{ ttsSoportado ? '✓ Soportado' : '✗ No disponible' }}
                  </span>
                </div>
                <p class="text-[11px] text-on-surface-variant">Confirmación auditiva hablada para las respuestas de Mei.</p>
              </div>
            </div>

            <!-- Voz de Mei -->
            <div *ngIf="ttsSoportado" class="p-3.5 rounded-xl bg-surface-container-low border border-surface-container space-y-2.5 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-bold text-on-surface">Voz de Mei</span>
                <span *ngIf="voice.vozActual() as v" class="text-[11px] text-on-surface-variant">
                  En uso: <strong class="text-on-surface">{{ v.nombre }}</strong> ({{ v.idioma }}, {{ v.genero }})
                </span>
              </div>
              <div class="flex flex-col sm:flex-row gap-2">
                <select
                  [ngModel]="vozElegida"
                  (ngModelChange)="cambiarVoz($event)"
                  aria-label="Voz de Mei"
                  class="flex-1 min-w-0 text-xs px-3 py-2 rounded-xl border border-outline-variant bg-surface"
                >
                  <option value="">Automática (femenina en español latinoamericano)</option>
                  <option *ngFor="let v of voice.vocesDisponibles()" [value]="v.voiceURI || v.name">
                    {{ v.name }} · {{ v.lang }}
                  </option>
                </select>
                <button
                  type="button"
                  (click)="probarVoz()"
                  class="px-4 py-2 rounded-xl border border-outline-variant text-xs font-bold hover:bg-surface-container flex items-center justify-center gap-1.5"
                >
                  <span class="material-symbols-outlined text-base">{{ voice.isSpeaking() ? 'stop_circle' : 'record_voice_over' }}</span>
                  {{ voice.isSpeaking() ? 'Detener' : 'Probar voz' }}
                </button>
              </div>
              <p *ngIf="voice.vocesDisponibles().length === 0" class="text-[11px] text-amber-800">
                El navegador no informa voces en español: Mei usará la voz predeterminada del sistema.
              </p>
              <p class="text-[11px] text-on-surface-variant">
                Las voces dependen del navegador y de Windows. Microsoft Edge ofrece voces naturales (por ejemplo, Camila o Dalia).
              </p>
            </div>
          </div>

          <!-- Reset demo data -->
          <div *ngIf="!api.activa" class="p-6 rounded-2xl bg-surface border border-outline-variant/40 shadow-xs flex items-center justify-between">
            <div>
              <h3 class="font-headline-md text-sm font-bold text-on-surface">Restablecer Información de Demostración</h3>
              <p class="text-xs text-on-surface-variant">Restaura la carta, las comandas activas y los clientes a sus valores iniciales.</p>
            </div>
            <button
              (click)="resetDemo()"
              class="px-4 py-2 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors"
            >
              Reiniciar Todo
            </button>
          </div>

        </div>

      </main>

    </div>
  `
})
export class AdminConfiguracionComponent {
  readonly ttsSoportado = typeof window !== 'undefined' && 'speechSynthesis' in window;
  readonly isTesting = signal<boolean>(false);
  readonly resultadoTest = signal<string | null>(null);
  readonly resultadoExito = signal<boolean>(false);

  constructor(
    public voice: VoiceAiService,
    private storage: StorageService,
    private notification: NotificationService,
    public api: ApiService
  ) {}

  /** URI de la voz preferida ('' = automática). */
  get vozElegida(): string {
    return this.storage.get<string | null>('voz_mei', null) ?? '';
  }

  cambiarVoz(uri: string): void {
    this.voice.setVozPreferida(uri || null);
    this.probarVoz();
  }

  probarVoz(): void {
    if (this.voice.isSpeaking()) {
      this.voice.stopSpeaking();
      return;
    }
    this.voice.speak('¡Hola! Soy Mei. Te recomiendo el Pollo Tipa Kay, un Arroz Chaufa Especial con Wantán Frito y una Inka Kola bien helada. Tu pedido suma S/ 75.00.');
  }

  async testConectividad(): Promise<void> {
    this.isTesting.set(true);
    this.resultadoTest.set(null);
    try {
      const salud = await this.api.request<{ status: string; database: string }>('GET', '/health');
      const disponible = salud.status === 'ok' && salud.database === 'up';
      this.resultadoExito.set(disponible);
      this.resultadoTest.set(disponible ? 'API operativa · PostgreSQL conectado' : 'La API responde, pero PostgreSQL está caído.');
    } catch (error) {
      this.resultadoExito.set(false);
      this.resultadoTest.set(mensajeApi(error));
    } finally {
      this.isTesting.set(false);
    }
  }

  resetDemo(): void {
    if (confirm('¿Restablecer todos los datos a la configuración inicial de Chifa Wok?')) {
      this.storage.resetAll();
      this.notification.success('Datos Restablecidos', 'Se recargará la aplicación.');
      setTimeout(() => window.location.reload(), 400);
    }
  }
}
