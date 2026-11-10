"""
camera_server/device_paths.py
-----------------------------
Which physical camera each OpenCV index is, on Windows, WITHOUT opening any camera (2026-11-11, the live "cameras returning no
images" report, docs/decisions/camera-identity-by-usb-path.md).

Measured on the kiosk PC: DirectShow and Media Foundation number the same six cameras in DIFFERENT orders, so "camera 2 failed
with DSHOW, try index 2 with MSMF" opened another physical camera; and the numbers change when a camera is moved to another USB
port. A camera's device interface path is stable for the port it is plugged into (these cameras have no serial number, so
Windows builds the instance id from the port), and both backends report it:

- DirectShow: the monikers of CLSID_VideoInputDeviceCategory, in order (OpenCV's CAP_DSHOW index N is the Nth), property
  "DevicePath".
- Media Foundation: MFEnumDeviceSources(video capture), in order (OpenCV's CAP_MSMF index N is the Nth), attribute
  MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_SYMBOLIC_LINK.

Both paths look like \\\\?\\usb#vid_0c45&pid_6366&mi_00#7&2a3b0f1&0&0000#{<interface class guid>}\\global; they differ only in
the interface class guid, so device_key() keeps the part before "#{" as the camera's identity.

Standard library only (ctypes): the kiosk's venv has no comtypes, and listing devices never opens or locks a camera, so it is
safe while the kiosk browser or a recording holds one.
"""

from __future__ import annotations

import logging
import sys
from dataclasses import dataclass
from typing import Optional

logger = logging.getLogger("device_paths")


@dataclass(frozen=True)
class Device:
    key: str  # device_key() of its path: the camera's identity (its USB port)
    name: str  # friendly name, e.g. "icspring camera"
    dshow: Optional[int]  # its OpenCV CAP_DSHOW index now, or None when DirectShow does not list it
    msmf: Optional[int]  # its OpenCV CAP_MSMF index now, or None


def device_key(path: Optional[str]) -> Optional[str]:
    """The part of a device interface path both backends share: lower case, no \\\\?\\ prefix, no interface class guid."""
    if not path:
        return None
    p = path.strip().lower()
    if p.startswith("\\\\?\\"):
        p = p[4:]
    cut = p.find("#{")
    if cut != -1:
        p = p[:cut]
    return p or None


def merge(dshow: list[tuple[Optional[str], str]], msmf: list[tuple[Optional[str], str]]) -> list[Device]:
    """
    One Device per physical camera from the two backends' lists of (path, name), each in its own index order. A position with
    no path (a virtual camera) still counts for the index of the ones after it, but is not a camera we can identify.
    Order: DirectShow's, then cameras only Media Foundation lists.
    """
    out: dict[str, dict] = {}
    for i, (path, name) in enumerate(dshow):
        key = device_key(path)
        if key and key not in out:
            out[key] = {"name": name, "dshow": i, "msmf": None}
    for i, (path, name) in enumerate(msmf):
        key = device_key(path)
        if not key:
            continue
        if key in out:
            if out[key]["msmf"] is None:
                out[key]["msmf"] = i
        else:
            out[key] = {"name": name, "dshow": None, "msmf": i}
    return [Device(key=k, name=v["name"] or "USB camera", dshow=v["dshow"], msmf=v["msmf"]) for k, v in out.items()]


def enumerate_cameras() -> Optional[list[Device]]:
    """The cameras attached now, or None when they cannot be listed (not Windows, or a COM failure): the caller then falls back
    to probing indices."""
    if sys.platform != "win32":
        return None
    try:
        dshow = _list_dshow()
    except Exception as e:  # noqa: BLE001 - one backend failing must not hide the other
        logger.warning("DirectShow device list failed: %s", e)
        dshow = None
    try:
        msmf = _list_msmf()
    except Exception as e:  # noqa: BLE001
        logger.warning("Media Foundation device list failed: %s", e)
        msmf = None
    if dshow is None and msmf is None:
        return None
    return merge(dshow or [], msmf or [])


# ── Windows COM through ctypes ──────────────────────────────────────────────────────────────────────────────────────────────

if sys.platform == "win32":
    import ctypes
    from ctypes import POINTER, byref, c_long, c_uint32, c_ulong, c_ushort, c_void_p

    class GUID(ctypes.Structure):
        _fields_ = [("Data1", c_ulong), ("Data2", c_ushort), ("Data3", c_ushort), ("Data4", ctypes.c_ubyte * 8)]

    class VARIANT(ctypes.Structure):
        # 16 bytes on 32-bit, 24 on 64-bit: vt + 3 reserved words, then the value union (a BSTR pointer here).
        _fields_ = [("vt", c_ushort), ("r1", c_ushort), ("r2", c_ushort), ("r3", c_ushort), ("val", c_void_p), ("pad", c_void_p)]

    _ole32 = ctypes.windll.ole32
    _oleaut32 = ctypes.windll.oleaut32
    _ole32.CoTaskMemFree.argtypes = [c_void_p]
    _ole32.CoTaskMemFree.restype = None

    def _guid(text: str) -> GUID:
        g = GUID()
        hr = _ole32.CLSIDFromString(ctypes.c_wchar_p(text), byref(g))
        if hr != 0:
            raise OSError(f"CLSIDFromString({text}) failed: 0x{hr & 0xFFFFFFFF:08x}")
        return g

    CLSID_SystemDeviceEnum = _guid("{62BE5D10-60EB-11d0-BD3B-00A0C911CE86}")
    IID_ICreateDevEnum = _guid("{29840822-5B84-11D0-BD3B-00A0C911CE86}")
    CLSID_VideoInputDeviceCategory = _guid("{860BB310-5D01-11d0-BD3B-00A0C911CE86}")
    IID_IPropertyBag = _guid("{55272A00-42CB-11CE-8135-00AA004BB851}")
    MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE = _guid("{c60ac5fe-252a-478f-a0ef-bc8fa5f7cad3}")
    MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID = _guid("{8ac3587a-4ae7-42d8-99e0-0a6013eef90f}")
    MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_SYMBOLIC_LINK = _guid("{58f0aad8-22bf-4f8a-bb3d-d2c4978c6e2f}")
    MF_DEVSOURCE_ATTRIBUTE_FRIENDLY_NAME = _guid("{60d0e559-52f8-4fa2-bbce-acdb34a8ec01}")

    CLSCTX_INPROC_SERVER = 1
    COINIT_MULTITHREADED = 0
    RPC_E_CHANGED_MODE = 0x80010106
    VT_BSTR = 8
    MF_VERSION = 0x00020070
    MFSTARTUP_FULL = 0

    def _method(obj: c_void_p, index: int, *argtypes):
        """The index-th method of a COM object's vtable, bound to the object; returns the raw HRESULT."""
        vtbl = ctypes.cast(obj, POINTER(POINTER(c_void_p)))[0]
        fn = ctypes.WINFUNCTYPE(c_long, c_void_p, *argtypes)(vtbl[index])
        return lambda *args: fn(obj, *args)

    def _release(obj: c_void_p) -> None:
        if obj:
            vtbl = ctypes.cast(obj, POINTER(POINTER(c_void_p)))[0]
            ctypes.WINFUNCTYPE(c_ulong, c_void_p)(vtbl[2])(obj)

    class _Com:
        """CoInitializeEx for this thread (captures run on worker threads), undone only if this call did it."""

        def __enter__(self):
            hr = _ole32.CoInitializeEx(None, COINIT_MULTITHREADED) & 0xFFFFFFFF
            self._undo = hr in (0, 1)  # S_OK, S_FALSE; RPC_E_CHANGED_MODE: already initialised another way, still usable
            if not self._undo and hr != RPC_E_CHANGED_MODE:
                raise OSError(f"CoInitializeEx failed: 0x{hr:08x}")
            return self

        def __exit__(self, *_):
            if self._undo:
                _ole32.CoUninitialize()

    def _bag_string(bag: c_void_p, prop: str) -> Optional[str]:
        var = VARIANT()
        hr = _method(bag, 3, ctypes.c_wchar_p, POINTER(VARIANT), c_void_p)(prop, byref(var), None)  # IPropertyBag::Read
        try:
            if hr != 0 or var.vt != VT_BSTR or not var.val:
                return None
            return ctypes.wstring_at(var.val)
        finally:
            _oleaut32.VariantClear(byref(var))

    def _list_dshow() -> list[tuple[Optional[str], str]]:
        out: list[tuple[Optional[str], str]] = []
        with _Com():
            dev_enum = c_void_p()
            hr = _ole32.CoCreateInstance(byref(CLSID_SystemDeviceEnum), None, CLSCTX_INPROC_SERVER, byref(IID_ICreateDevEnum), byref(dev_enum))
            if hr != 0:
                raise OSError(f"CoCreateInstance(SystemDeviceEnum) failed: 0x{hr & 0xFFFFFFFF:08x}")
            try:
                monikers = c_void_p()
                # ICreateDevEnum::CreateClassEnumerator; S_FALSE and a null enumerator when the category is empty.
                hr = _method(dev_enum, 3, POINTER(GUID), POINTER(c_void_p), c_ulong)(byref(CLSID_VideoInputDeviceCategory), byref(monikers), 0)
                if hr != 0 or not monikers:
                    return out
                try:
                    while True:
                        moniker = c_void_p()
                        fetched = c_ulong()
                        hr = _method(monikers, 3, c_ulong, POINTER(c_void_p), POINTER(c_ulong))(1, byref(moniker), byref(fetched))  # Next
                        if hr != 0 or fetched.value == 0:
                            break
                        try:
                            bag = c_void_p()
                            # IMoniker::BindToStorage (IUnknown 0-2, IPersist 3, IPersistStream 4-7, BindToObject 8).
                            hr = _method(moniker, 9, c_void_p, c_void_p, POINTER(GUID), POINTER(c_void_p))(None, None, byref(IID_IPropertyBag), byref(bag))
                            path = name = None
                            if hr == 0 and bag:
                                try:
                                    path = _bag_string(bag, "DevicePath")
                                    name = _bag_string(bag, "FriendlyName")
                                finally:
                                    _release(bag)
                            out.append((path, name or ""))
                        finally:
                            _release(moniker)
                finally:
                    _release(monikers)
            finally:
                _release(dev_enum)
        return out

    def _attr_string(obj: c_void_p, key: GUID) -> Optional[str]:
        text = ctypes.c_void_p()
        length = c_uint32()
        hr = _method(obj, 13, POINTER(GUID), POINTER(c_void_p), POINTER(c_uint32))(byref(key), byref(text), byref(length))  # GetAllocatedString
        if hr != 0 or not text:
            return None
        try:
            return ctypes.wstring_at(text.value, length.value)
        finally:
            _ole32.CoTaskMemFree(text)

    def _list_msmf() -> list[tuple[Optional[str], str]]:
        out: list[tuple[Optional[str], str]] = []
        mfplat = ctypes.windll.mfplat
        mf = ctypes.windll.mf
        with _Com():
            hr = mfplat.MFStartup(MF_VERSION, MFSTARTUP_FULL)
            if hr != 0:
                raise OSError(f"MFStartup failed: 0x{hr & 0xFFFFFFFF:08x}")
            try:
                attrs = c_void_p()
                hr = mfplat.MFCreateAttributes(byref(attrs), 1)
                if hr != 0:
                    raise OSError(f"MFCreateAttributes failed: 0x{hr & 0xFFFFFFFF:08x}")
                try:
                    hr = _method(attrs, 24, POINTER(GUID), POINTER(GUID))(  # IMFAttributes::SetGUID
                        byref(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE), byref(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID)
                    )
                    if hr != 0:
                        raise OSError(f"SetGUID failed: 0x{hr & 0xFFFFFFFF:08x}")
                    devices = POINTER(c_void_p)()
                    count = c_uint32()
                    mf.MFEnumDeviceSources.argtypes = [c_void_p, POINTER(POINTER(c_void_p)), POINTER(c_uint32)]
                    hr = mf.MFEnumDeviceSources(attrs, byref(devices), byref(count))
                    if hr != 0:
                        raise OSError(f"MFEnumDeviceSources failed: 0x{hr & 0xFFFFFFFF:08x}")
                    try:
                        for i in range(count.value):
                            activate = c_void_p(devices[i])
                            try:
                                path = _attr_string(activate, MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_SYMBOLIC_LINK)
                                name = _attr_string(activate, MF_DEVSOURCE_ATTRIBUTE_FRIENDLY_NAME)
                                out.append((path, name or ""))
                            finally:
                                _release(activate)
                    finally:
                        if devices:
                            _ole32.CoTaskMemFree(ctypes.cast(devices, c_void_p))
                finally:
                    _release(attrs)
            finally:
                mfplat.MFShutdown()
        return out


if __name__ == "__main__":  # python device_paths.py: print what both backends list (read-only; opens no camera)
    logging.basicConfig(level=logging.INFO)
    if sys.platform == "win32":
        print("DSHOW:", _list_dshow())
        print("MSMF: ", _list_msmf())
    for d in enumerate_cameras() or []:
        print(d)
