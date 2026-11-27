import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

abstract final class BrandColors {
  static const background = Color(0xff0b192e);
  static const surface = Color(0xff0f2538);
  static const accent = Color(0xff55d9bf);
  static const text = Color(0xfff2f8ff);
  static const muted = Color(0xff8892b0);
  static const danger = Color(0xffff6b6b);
}

TextStyle brandMonospace(BuildContext context) => GoogleFonts.sourceCodePro(
  textStyle: Theme.of(context).textTheme.titleMedium,
);

ThemeData buildTheme() {
  final colorScheme = ColorScheme.fromSeed(
    seedColor: BrandColors.accent,
    brightness: Brightness.dark,
    primary: BrandColors.accent,
    onPrimary: BrandColors.background,
    surface: BrandColors.background,
    onSurface: BrandColors.text,
    error: BrandColors.danger,
  );
  final base = ThemeData(colorScheme: colorScheme, useMaterial3: true);
  return base.copyWith(
    scaffoldBackgroundColor: BrandColors.background,
    textTheme: base.textTheme.apply(
      fontFamily: GoogleFonts.nunito().fontFamily,
    ),
    cardTheme: const CardThemeData(color: BrandColors.surface),
    inputDecorationTheme: const InputDecorationTheme(
      border: OutlineInputBorder(),
    ),
    navigationRailTheme: const NavigationRailThemeData(
      backgroundColor: BrandColors.surface,
    ),
  );
}
