import { Component } from '@angular/core';
import { AuthLayout } from '../../components/auth-layout/auth-layout';

@Component({
  imports: [AuthLayout],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {}
