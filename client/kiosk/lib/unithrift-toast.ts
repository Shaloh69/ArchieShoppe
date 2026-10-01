import { addToast } from "@heroui/toast";
import { TOAST_TIMEOUT } from "@unithrift/design-system/react";

interface ToastInput {
  title: string;
  description?: string;
}

// "solid" rather than shop/admin's "flat": kiosk is read at arm's length on a touchscreen,
// where the lower-contrast flat fill is a worse fit than it is on a desk-distance web app.

export const notifySuccess = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "success",
    variant: "solid",
    timeout: TOAST_TIMEOUT.default,
    shouldShowTimeoutProgress: true,
  });

export const notifyError = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "danger",
    variant: "solid",
    timeout: TOAST_TIMEOUT.error,
    shouldShowTimeoutProgress: true,
  });

export const notifyInfo = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "primary",
    variant: "solid",
    timeout: TOAST_TIMEOUT.default,
    shouldShowTimeoutProgress: true,
  });
