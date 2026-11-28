import 'dart:async';

import 'package:codeswot_dashboard/app/theme.dart';
import 'package:codeswot_dashboard/features/auth/auth_cubit.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

class SignInPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final isLocked = context.select<AuthCubit, bool>(
      (cubit) => cubit.state.isLocked,
    );
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 400),
            child: isLocked
                ? const _BiometricUnlockView()
                : const _SignInForm(),
          ),
        ),
      ),
    );
  }
}

class _BiometricUnlockView extends StatefulWidget {
  const new();

  @override
  State<_BiometricUnlockView> createState() => _BiometricUnlockViewState();
}

class _BiometricUnlockViewState extends State<_BiometricUnlockView> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final cubit = context.read<AuthCubit>();
      if (cubit.state.status == AuthStatus.locked &&
          cubit.state.error.isEmpty) {
        unawaited(cubit.unlockWithBiometrics());
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AuthCubit>().state;
    final unlocking = state.status == AuthStatus.unlocking;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const _Brand(),
        const SizedBox(height: 32),
        Center(
          child: Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: BrandColors.surface,
              border: Border.all(
                color: BrandColors.accent.withValues(alpha: 0.4),
              ),
            ),
            child: const Icon(
              Icons.fingerprint,
              size: 40,
              color: BrandColors.accent,
            ),
          ),
        ),
        if (state.email.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(
            state.email,
            textAlign: TextAlign.center,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: BrandColors.muted),
          ),
        ],
        if (state.error.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(
            state.error,
            textAlign: TextAlign.center,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
        ],
        const SizedBox(height: 24),
        FilledButton.icon(
          onPressed: unlocking
              ? null
              : () =>
                    unawaited(context.read<AuthCubit>().unlockWithBiometrics()),
          icon: unlocking
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.fingerprint),
          label: Text(
            unlocking ? 'Authenticating...' : 'Unlock with biometrics',
          ),
        ),
        const SizedBox(height: 12),
        TextButton(
          onPressed: unlocking ? null : context.read<AuthCubit>().signOut,
          child: const Text('Sign in with password'),
        ),
      ],
    );
  }
}

class _SignInForm extends StatefulWidget {
  const new();

  @override
  State<_SignInForm> createState() => _SignInFormState();
}

class _SignInFormState extends State<_SignInForm> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    unawaited(
      context.read<AuthCubit>().signIn(
        email: _email.text,
        password: _password.text,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AuthCubit>().state;
    final signingIn = state.status == AuthStatus.signingIn;
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _Brand(),
          const SizedBox(height: 32),
          TextFormField(
            controller: _email,
            decoration: const InputDecoration(labelText: 'Email'),
            keyboardType: TextInputType.emailAddress,
            autofillHints: const [AutofillHints.email],
            validator: (value) =>
                (value ?? '').contains('@') ? null : 'Enter your email',
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: _password,
            decoration: const InputDecoration(labelText: 'Password'),
            obscureText: true,
            autofillHints: const [AutofillHints.password],
            validator: (value) =>
                (value ?? '').isEmpty ? 'Enter your password' : null,
            onFieldSubmitted: (_) => _submit(),
          ),
          if (state.error.isNotEmpty) ...[
            const SizedBox(height: 16),
            Text(
              state.error,
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: signingIn ? null : _submit,
            child: signingIn
                ? const SizedBox.square(
                    dimension: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text('Sign in'),
          ),
        ],
      ),
    );
  }
}

class _Brand extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          '{C}',
          style: brandMonospace(context).copyWith(
            fontSize: 48,
            color: BrandColors.accent,
          ),
        ),
        const SizedBox(height: 8),
        Text('codeswot dashboard', style: brandMonospace(context)),
      ],
    );
  }
}
