import { addToast } from "@heroui/toast";
import { TOAST_TIMEOUT } from "@unithrift/design-system/react";

interface ToastInput {
  title: string;
  description?: string;
}

export const notifySuccess = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "success",
    variant: "flat",
    timeout: TOAST_TIMEOUT.default,
    shouldShowTimeoutProgress: true,
  });

export const notifyError = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "danger",
    variant: "flat",
    timeout: TOAST_TIMEOUT.error,
    shouldShowTimeoutProgress: true,
  });

export const notifyInfo = ({ title, description }: ToastInput) =>
  addToast({
    title,
    description,
    color: "primary",
    variant: "flat",
    timeout: TOAST_TIMEOUT.default,
    shouldShowTimeoutProgress: true,
  });
