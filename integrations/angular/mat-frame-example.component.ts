// Angular example (standalone component). In main.ts add once:  import 'matframe';
import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, OnInit, ViewChild } from '@angular/core';
import type { MatFrameElement } from 'matframe';

@Component({
  selector: 'app-widget',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <!-- Use [attr.x] bindings: MatFrame reads attributes, not properties. -->
    <mat-frame
      #frame
      [attr.src]="url"
      [attr.theme]="theme"
      [attr.origin]="origin"
      sandbox="trusted"
      auto-height
      lazy
      handshake
      (mf-ready)="onReady()"
      (mf-resize)="onResize($event)"
      (mf-error)="onError($event)">
    </mat-frame>
  `
})
export class WidgetComponent implements OnInit {
  @ViewChild('frame', { static: true }) frame!: ElementRef<MatFrameElement>;

  url = 'https://widget.example.com';
  origin = 'https://widget.example.com';
  theme: 'light' | 'dark' = 'light';
  height = 0;

  ngOnInit(): void {
    // Functions the embedded page can call with MatFrame.child.call('save', data)
    this.frame.nativeElement.expose({ save: (data: unknown) => console.log('saved', data) });
  }

  async onReady(): Promise<void> {
    const info = await this.frame.nativeElement.call<{ users: number }>('getInfo');
    console.log(info.users);
  }

  onResize(e: Event): void {
    this.height = (e as CustomEvent<{ height: number }>).detail.height;
  }

  onError(e: Event): void {
    console.warn('MatFrame fallback:', (e as CustomEvent<{ reason: string }>).detail.reason);
  }

  toggleTheme(): void {
    this.theme = this.theme === 'light' ? 'dark' : 'light'; // synced into the child automatically
  }
}
