import { Component } from '@angular/core';
import { AuthLayout } from '../../components/auth-layout/auth-layout';

@Component({
  imports: [AuthLayout],
  selector: 'app-signup',
  styleUrl: './signup.css',
  templateUrl: './signup.html',
})
export class Signup {}
