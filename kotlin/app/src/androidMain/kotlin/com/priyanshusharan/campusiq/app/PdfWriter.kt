@file:Suppress("PackageDirectoryMismatch")

// Android only lets this package answer a print adapter without opening the print dialog.
package android.print

import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import java.io.File

/** Writes what a page would print into a PDF file. */
fun PrintDocumentAdapter.writePdf(file: File, onDone: (error: String?) -> Unit) {
    val attributes = PrintAttributes.Builder()
        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
        .setResolution(PrintAttributes.Resolution("pdf", "pdf", 600, 600))
        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
        .build()
    onLayout(
        null, attributes, CancellationSignal(),
        object : PrintDocumentAdapter.LayoutResultCallback() {
            override fun onLayoutFinished(info: PrintDocumentInfo, changed: Boolean) {
                val target = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_WRITE or ParcelFileDescriptor.MODE_CREATE or ParcelFileDescriptor.MODE_TRUNCATE)
                onWrite(
                    arrayOf(PageRange.ALL_PAGES), target, CancellationSignal(),
                    object : PrintDocumentAdapter.WriteResultCallback() {
                        override fun onWriteFinished(pages: Array<PageRange>) = finish(null)
                        override fun onWriteFailed(error: CharSequence?) = finish(error?.toString() ?: "The report could not be written.")
                        private fun finish(error: String?) {
                            target.close()
                            onDone(error)
                        }
                    },
                )
            }

            override fun onLayoutFailed(error: CharSequence?) = onDone(error?.toString() ?: "The report could not be laid out.")
        },
        null,
    )
}
