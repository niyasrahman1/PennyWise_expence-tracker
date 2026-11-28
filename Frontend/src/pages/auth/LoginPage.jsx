import AuthForm from './AuthForm.jsx';
import AuthLayout from './AuthLayout.jsx';

export default function LoginPage() {
  return <AuthLayout><AuthForm mode="login" /></AuthLayout>;
}
