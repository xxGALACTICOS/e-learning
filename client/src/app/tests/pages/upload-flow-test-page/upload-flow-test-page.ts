import { Component } from '@angular/core';
import { UploadVideoTestComponent } from '../../components/upload-video-test/upload-video-test';
import { WatchVideoTestComponent } from '../../components/watch-video-test/watch-video-test';

@Component({
  selector: 'app-upload-flow-test-page',
  standalone: true,
  imports: [UploadVideoTestComponent, WatchVideoTestComponent],
  templateUrl: './upload-flow-test-page.html',
  styleUrl: './upload-flow-test-page.css',
})
export class UploadFlowTestPage {}
