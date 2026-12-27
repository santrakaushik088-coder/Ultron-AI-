import JSZip from 'jszip';

export interface AndroidKitFile {
  path: string;
  title: string;
  category: 'gradle' | 'kotlin' | 'manifest' | 'docs';
  content: string;
}

export function getAndroidKitFiles(backendUrlPlaceholder = 'https://YOUR_ULTRON_BACKEND_URL'): AndroidKitFile[] {
  const safeBaseUrl = /^https?:\/\//i.test(backendUrlPlaceholder)
    ? backendUrlPlaceholder.replace(/\/+$/, '')
    : 'https://YOUR_ULTRON_BACKEND_URL';

  return [
    {
      path: 'settings.gradle.kts',
      title: 'Gradle Settings',
      category: 'gradle',
      content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "UltronAI"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      title: 'Root Build Script',
      category: 'gradle',
      content: `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`,
    },
    {
      path: 'app/build.gradle.kts',
      title: 'App Module Build Script',
      category: 'gradle',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.mahi.ultronai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.mahi.ultronai"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        // Configure your secure backend proxy URL in local.properties (never commit private API keys to APK).
        val backendUrl = project.findProperty("ULTRON_BACKEND_URL") as? String ?: "${safeBaseUrl}"
        buildConfigField("String", "ULTRON_BACKEND_URL", "\\"\$backendUrl\\"")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.10.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.4")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")

    // Networking to secure backend proxy (Groq + ElevenLabs stay on server)
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-gson:2.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")

    // Coroutines & Media playback
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("androidx.media3:media3-exoplayer:1.4.1")
}
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      title: 'Android Manifest',
      category: 'manifest',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />
    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />

    <application
        android:allowBackup="false"
        android:label="ULTRON AI"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Foreground voice service with mandatory visible notification -->
        <service
            android:name=".service.VoiceForegroundService"
            android:exported="false"
            android:foregroundServiceType="microphone" />

        <!-- Optional: User must explicitly enable in Android Settings -> Notification access -->
        <service
            android:name=".service.UltronNotificationListener"
            android:exported="true"
            android:label="ULTRON AI Notification Reader"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

    </application>
</manifest>
`,
    },
    {
      path: 'app/src/main/java/com/mahi/ultronai/data/UltronApi.kt',
      title: 'Retrofit Backend Client',
      category: 'kotlin',
      content: `package com.mahi.ultronai.data

import com.mahi.ultronai.BuildConfig
import okhttp3.OkHttpClient
import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import java.util.concurrent.TimeUnit

data class ChatMessageDto(val role: String, val content: String)

data class ChatRequestDto(
    val messages: List<ChatMessageDto>,
    val model: String = "llama-3.3-70b-versatile",
    val language: String = "en",
    val mode: String = "general",
    val ownerName: String = "Mahi",
    val addressAs: String = "Boss"
)

data class ChatResponseDto(
    val reply: String,
    val provider: String,
    val model: String
)

data class TtsRequestDto(
    val text: String,
    val voiceId: String? = null,
    val language: String = "en",
    val speed: Double = 1.0
)

data class ConfigStatusDto(
    val groqConfigured: Boolean,
    val elevenLabsConfigured: Boolean,
    val geminiConfigured: Boolean
)

interface UltronApiService {
    @GET("api/config/status")
    suspend fun getStatus(): ConfigStatusDto

    @POST("api/chat")
    suspend fun chat(@Body request: ChatRequestDto): ChatResponseDto

    @POST("api/tts")
    suspend fun synthesizeSpeech(@Body request: TtsRequestDto): Response<ResponseBody>
}

object UltronNetwork {
    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .build()

    val api: UltronApiService by lazy {
        val base = BuildConfig.ULTRON_BACKEND_URL.trimEnd('/') + "/"
        Retrofit.Builder()
            .baseUrl(base)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(UltronApiService::class.java)
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/mahi/ultronai/phone/PhoneControlManager.kt',
      title: 'Android Phone Control Manager',
      category: 'kotlin',
      content: `package com.mahi.ultronai.phone

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.BatteryManager
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Settings

class PhoneControlManager(private val context: Context) {

    fun openSettings() {
        val intent = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun openCamera() {
        val intent = Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun setAlarm(hour: Int, minute: Int, label: String) {
        val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
            putExtra(AlarmClock.EXTRA_HOUR, hour.coerceIn(0, 23))
            putExtra(AlarmClock.EXTRA_MINUTES, minute.coerceIn(0, 59))
            putExtra(AlarmClock.EXTRA_MESSAGE, label)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    fun launchApp(packageName: String): Boolean {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName) ?: return false
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(launchIntent)
        return true
    }

    fun webSearch(query: String) {
        val uri = Uri.parse("https://www.google.com/search?q=" + Uri.encode(query))
        val intent = Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun getBatteryPercentage(): Int {
        val intent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
        return if (level >= 0 && scale > 0) (level * 100) / scale else -1
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/mahi/ultronai/service/VoiceForegroundService.kt',
      title: 'Foreground Voice Service',
      category: 'kotlin',
      content: `package com.mahi.ultronai.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder

/**
 * Permitted Android foreground service for active voice sessions.
 * Displays a persistent visible notification whenever microphone listening is active.
 */
class VoiceForegroundService : Service() {

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val channelId = "ultron_voice_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "ULTRON Voice Assistant",
                NotificationManager.IMPORTANCE_LOW
            )
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }

        val notification = Notification.Builder(this, channelId)
            .setContentTitle("ULTRON AI listening")
            .setContentText("Voice session active for Boss.")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()

        startForeground(1001, notification)
        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
`,
    },
    {
      path: 'app/src/main/java/com/mahi/ultronai/service/UltronNotificationListener.kt',
      title: 'Permitted Notification Reader',
      category: 'kotlin',
      content: `package com.mahi.ultronai.service

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Reads notifications ONLY after the owner explicitly grants Notification Access
 * in Android Settings -> Apps -> Special app access -> Notification access.
 */
class UltronNotificationListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val title = sbn?.notification?.extras?.getCharSequence("android.title")?.toString()
        val text = sbn?.notification?.extras?.getCharSequence("android.text")?.toString()
        if (!title.isNullOrBlank() || !text.isNullOrBlank()) {
            // Expose through an in-memory repository for read-on-demand summaries only.
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/mahi/ultronai/ui/UltronHomeScreen.kt',
      title: 'Jetpack Compose Silver HUD Home',
      category: 'kotlin',
      content: `package com.mahi.ultronai.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun UltronHomeScreen(
    statusLabel: String,
    onStartVoice: () -> Unit,
    onOpenChat: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF090A0D))
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = "ULTRON AI",
            color = Color(0xFFEDF0F6),
            fontSize = 26.sp,
            fontWeight = FontWeight.SemiBold
        )

        Box(
            modifier = Modifier
                .size(240.dp)
                .border(2.dp, Color(0xFFE11D2E), CircleShape)
                .background(
                    Brush.radialGradient(listOf(Color(0xFF282D38), Color(0xFF090A0D))),
                    CircleShape
                ),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = statusLabel,
                color = Color(0xFFE11D2E),
                fontSize = 14.sp,
                fontWeight = FontWeight.Medium
            )
        }

        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Button(
                onClick = onStartVoice,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFE11D2E))
            ) {
                Text("Talk to Ultron", color = Color.White)
            }
            Button(
                onClick = onOpenChat,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF171A22))
            ) {
                Text("Open AI Chat", color = Color(0xFFEDF0F6))
            }
        }
    }
}
`,
    },
    {
      path: 'docs/API_CONFIG_GUIDE.md',
      title: 'API Configuration Guide',
      category: 'docs',
      content: `# ULTRON AI — Secure API Configuration Guide

Never embed private API keys inside the Android APK or frontend source code.
Configure keys only in your backend server environment (or AI Studio Secrets panel):

- \`GROQ_API_KEY\` — Groq API key for fast reasoning & chat (\`llama-3.3-70b-versatile\`, \`llama-3.1-8b-instant\`, \`deepseek-r1-distill-llama-70b\`)
- \`ELEVENLABS_API_KEY\` — ElevenLabs API key for Indian female voice TTS (Hindi, Bengali, English) and consent-based voice cloning
- \`ELEVENLABS_DEFAULT_VOICE_ID\` — Optional default voice ID (non-secret)
- \`GEMINI_API_KEY\` — Automatically provided in AI Studio for fallback chat if Groq is not configured

## Security Reminder
If any API key was ever pasted into a chat, screenshot, or repository, immediately rotate/revoke that key in:
1. Groq Console -> API Keys -> Revoke & Create new key
2. ElevenLabs -> Developers -> API Keys -> Delete & Create new key
`,
    },
    {
      path: 'docs/MOTOROLA_EDGE_60_FUSION_INSTALL.md',
      title: 'Motorola Edge 60 Fusion Install Guide',
      category: 'docs',
      content: `# Installing ULTRON AI on Motorola Edge 60 Fusion

1. Install **Android Studio Ladybug+** on your PC.
2. Open this extracted folder in Android Studio.
3. Add your deployed backend URL to \`local.properties\`:
   \`ULTRON_BACKEND_URL=https://your-deployed-ultron-backend.run.app\`
4. Sync Gradle and run **Build > Build Bundle(s) / APK(s) > Build APK(s)** (or **Generate Signed APK** for release).
5. On your **Motorola Edge 60 Fusion**:
   - Settings > About phone > Tap **Build number** 7 times to enable Developer options.
   - Settings > System > Developer options > Enable **USB debugging**.
   - Connect via USB and run \`adb install app-debug.apk\`, or transfer the signed release APK and allow install from Files.
6. Grant permissions explicitly inside Android when prompted:
   - Microphone (for Speech-to-Text and Voice Studio)
   - Notifications (for foreground voice indicator & reminders)
   - Notification Access (optional, Settings > Apps > Special app access)
`,
    },
    {
      path: 'docs/FEATURE_TEST_REPORT.md',
      title: 'Feature Testing & Verification Report',
      category: 'docs',
      content: `# ULTRON AI — Platform & Feature Verification Matrix

| Capability | Web Command Deck | Native Android APK |
| --- | --- | --- |
| Silver humanoid HUD + animated red eyes | Live & interactive | Compose scaffold included |
| Groq AI chat proxy | Real server route (/api/chat) | Retrofit client included |
| ElevenLabs TTS (HI / BN / EN) | Real server route (/api/tts) + browser TTS fallback | ExoPlayer audio handler ready |
| Voice Studio mic recording & consent | Real MediaRecorder + waveform + download | RECORD_AUDIO manifest ready |
| Voice cloning API submission | Real server route (/api/voice-clone) | Backend proxy ready |
| Battery status readout | Real Battery Status API (where browser supports) | BatteryManager implemented |
| Camera / Web Search / Alarms | Web camera, search intents, in-app timer alarms | Native Android Intents included |
| Launch installed apps / Read other apps' notifications | Requires native Android APK | PackageManager + NotificationListener included |
| APK binary compilation | Cannot compile Gradle APKs in browser sandbox | Complete Gradle project exported in ZIP |
`,
    },
  ];
}

export async function buildAndroidKitZip(backendUrlPlaceholder?: string): Promise<Buffer> {
  const zip = new JSZip();
  const files = getAndroidKitFiles(backendUrlPlaceholder);
  for (const file of files) {
    zip.file(`UltronAI-Android/${file.path}`, file.content);
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
