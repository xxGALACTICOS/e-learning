import { Routes } from '@angular/router';
import { Home } from './home/pages/home';
import { Login } from './auth/pages/login/login';
import { Signup } from './auth/pages/signup/signup';
import { InstructorPage } from './instructors/pages/instructor-page/instructor-page';

export const routes: Routes = [
    {
        path: "",
        component: Home
    },
    {
        path: "login",
        component: Login
    },
    {
        path: "signup",
        component: Signup
    },
    {
        path: "instructor/:username",
        component: InstructorPage
    }
];
