# Keep WebView JavaScript bridges used by TRIBE web bundle
-keepattributes JavascriptInterface
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep TRIBE native classes, services & receivers
-keep class com.tribe.gymtrack.** { *; }

# Keep AndroidX Health Connect & Coroutines reflection metadata
-keep class androidx.health.connect.** { *; }
-dontwarn androidx.health.connect.**
-dontwarn kotlinx.coroutines.**
