import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-footer',
  templateUrl: './footer.html',
})
export class Footer {
  protected preventNavigation(event: Event): void {
    event.preventDefault();
  }
}
