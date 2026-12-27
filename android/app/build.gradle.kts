import javax.inject.Inject

plugins { id("com.android.application") }

/** Puts the page inside the app, from the same files the website uses. */
abstract class CopyPage : DefaultTask() {
    @get:InputFiles @get:PathSensitive(PathSensitivity.RELATIVE) abstract val page: ConfigurableFileCollection
    @get:Internal abstract val root: DirectoryProperty
    @get:OutputDirectory abstract val output: DirectoryProperty
    @get:Inject abstract val fs: FileSystemOperations

    @TaskAction fun copy() {
        val base = root.get().asFile
        fs.sync {
            into(output.dir("web"))
            page.files.forEach { file -> from(file) { into(file.parentFile.relativeTo(base).path) } }
        }
    }
}

val site = rootDir.parentFile
val copyPage = tasks.register<CopyPage>("copyPage") {
    root = site
    page.from(site.resolve("app-files.txt").readLines().filter { it.isNotBlank() }.map { site.resolve(it) })
}

android {
    namespace = "io.github.siddhakarora7art.whosthere"
    compileSdk = 36
    defaultConfig {
        applicationId = "io.github.siddhakarora7art.whosthere"
        minSdk = 28
        targetSdk = 36
        // Google Play wants a higher number for every upload; the build on GitHub counts up by itself.
        versionCode = System.getenv("BUILD_NUMBER")?.toInt() ?: 1
        versionName = "1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    signingConfigs {
        create("upload") {
            System.getenv("UPLOAD_KEY_FILE")?.let {
                storeFile = file(it)
                storeType = "PKCS12"
                storePassword = System.getenv("UPLOAD_KEY_PASSWORD")
                keyAlias = "upload"
                keyPassword = System.getenv("UPLOAD_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            if (System.getenv("UPLOAD_KEY_FILE") != null) signingConfig = signingConfigs.getByName("upload")
        }
    }
    sourceSets.getByName("androidTest").assets.srcDir(site.resolve("test-files"))
}

androidComponents.onVariants { it.sources.assets?.addGeneratedSourceDirectory(copyPage, CopyPage::output) }

dependencies {
    implementation("androidx.activity:activity:1.10.1")
    implementation("com.google.mlkit:text-recognition:16.0.1") // carries its own reader, so it works offline
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test:core:1.6.1")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
