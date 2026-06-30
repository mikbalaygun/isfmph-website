import '@testing-library/jest-dom'

// jsdom's HTMLInputElement.files is read-only (getter only).
// Patch it to be writable so DataTransfer-based file restoration works in tests.
// In real browsers, files is already writable via DataTransfer.
const origDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files')
if (origDescriptor) {
  const origGet = origDescriptor.get!
  Object.defineProperty(HTMLInputElement.prototype, 'files', {
    get() {
      return this.__files ?? origGet.call(this)
    },
    set(val: FileList | null) {
      this.__files = val
    },
    configurable: true,
    enumerable: true,
  })
}

// Polyfill DataTransfer for jsdom (needed for file input state restoration in tests)
if (typeof globalThis.DataTransfer === 'undefined') {
  class DataTransferPolyfill {
    private _files: File[] = []
    items = {
      add: (file: File) => { this._files.push(file) },
    }
    get files(): FileList {
      const arr = [...this._files]
      Object.defineProperties(arr, {
        item: { value: (i: number) => arr[i] ?? null },
      })
      return arr as unknown as FileList
    }
  }
  globalThis.DataTransfer = DataTransferPolyfill as unknown as typeof DataTransfer
}
