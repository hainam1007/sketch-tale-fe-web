import { useEffect, useRef, useState } from "react";
import { onlineManager, skipToken, useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CatalogPendingError } from "../../lib/catalogRows";
import { useAdminSession } from "./useAdminSession";

function activeState(kind, item) {
  if (kind === "plans" || kind === "credits")
    return typeof item?.isActive === "boolean" ? item.isActive : null;
  const status = String(item?.status).toLowerCase();
  if (["active", "2"].includes(status)) return true;
  if (["inactive", "3"].includes(status)) return false;
  return null;
}

function isUncertainWrite(error) {
  return error?.code === "NETWORK_ERROR" || error?.status >= 500;
}

function matchesWrite(kind, rows, expected) {
  if (!expected?.id || !Array.isArray(rows)) return false;
  const row = rows.find(item => item.id === expected.id);
  if (!row) return false;
  if (!expected.payload) return activeState(kind, row) === expected.active;
  return Object.entries(expected.payload).every(([key, value]) => {
    if (["description", "imageUrl"].includes(key) && value === "" && row[key] === null) return true;
    return Object.is(row[key], value);
  });
}

export function useCatalogQuery({ queryKey, queryFn, staleTime, mock }) {
  const client = useQueryClient();
  // The owning page is keyed by user and catalog. Never store tokens in the key.
  const [mutationKey] = useState(() => ["catalog-write", ...queryKey]);
  const checkSession = useAdminSession(mock);
  const [verifyOnReturn] = useState(() =>
    Boolean(client.getQueryData(mutationKey) && client.getQueryData(queryKey)));
  const query = useQuery({
    queryKey,
    ...(mock && { networkMode: "always" }),
    ...(staleTime !== undefined && { staleTime }),
    refetchOnMount: !verifyOnReturn,
    queryFn: context => {
      checkSession();
      return queryFn(context);
    },
  });
  const { refetch } = query;
  useEffect(() => {
    if (!verifyOnReturn) return;
    // Skip a discarded mount and share any read already in progress.
    let active = true;
    queueMicrotask(() => {
      if (active) void refetch({ cancelRefetch: false });
    });
    return () => { active = false; };
  }, [verifyOnReturn, refetch]);
  return { query, queryKey, checkSession, mutationKey, mock };
}

export function useCatalogActions({ kind, service, query, queryKey, refresh, checkSession, mutationKey, mock }) {
  const client = useQueryClient();
  const writing = useIsMutating({ mutationKey, exact: true }) > 0;
  const { data: pending } = useQuery({ queryKey: mutationKey, queryFn: skipToken });
  const [reviewed, setReviewed] = useState(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  function check() {
    if (!mounted.current) throw new Error("Bạn đã rời danh mục.");
    checkSession();
  }

  async function refreshWrite(expected) {
    checkSession();
    // The request already completed. Its result still matters after navigation.
    client.setQueryData(mutationKey, expected);
    await refresh();
    checkSession();
  }

  // Run the guard immediately. A paused mutation would replay on reconnect.
  const mutationOptions = { mutationKey, networkMode: "always" };
  function requireConnection() {
    if (!mock && !onlineManager.isOnline())
      throw new Error("Chưa gửi thay đổi. Khi có kết nối, hãy kiểm tra nội dung và xác nhận lại.");
  }

  async function write(operation) {
    requireConnection();
    try {
      return await operation();
    } catch (error) {
      checkSession();
      if (isUncertainWrite(error)) {
        // Only a later successful list read can resolve an ambiguous response.
        client.setQueryData(mutationKey, {
          uncertain: true,
          reads: client.getQueryState(queryKey)?.dataUpdateCount,
        });
      }
      throw error;
    }
  }

  async function saveRecord({ id, original, payload }) {
    check();
    requireConnection();
    let savedId = id;
    if (!id) {
      const created = await write(() => service.create({ kind, payload }));
      savedId = typeof created?.id === "string" && created.id.trim() ? created.id : null;
    } else {
      let latest;
      try {
        latest = await service.get({ kind, id });
      } catch (error) {
        if (error.code === "SESSION_CHANGED" || error instanceof CatalogPendingError) throw error;
        throw new Error("Chưa gửi thay đổi vì không đọc lại được bản ghi. Hãy thử lại.");
      }
      check();
      if (latest?.id !== id || original?.id !== id ||
          Object.keys(payload).some(key => !Object.is(original[key], latest[key]))) {
        throw new Error("Dữ liệu đã thay đổi từ khi mở biểu mẫu. Hãy giữ lại nội dung cần sửa và mở lại bản ghi.");
      }
      await write(() => service.update({ kind, id, payload }));
    }
    checkSession();
    return { id: savedId, payload };
  }

  const toggle = useMutation({
    ...mutationOptions,
    mutationFn: async (item) => {
      check();
      requireConnection();
      const latest = await service.get({ kind, id: item.id });
      check();
      const active = activeState(kind, item);
      if (!latest || latest.id !== item.id || active === null ||
          activeState(kind, latest) !== active || service.sameTarget?.(item, latest, kind) === false)
        throw new Error("Bản ghi đã thay đổi hoặc không khớp. Hãy làm mới danh sách.");
      const change = kind === "plans" || kind === "credits"
        ? { isActive: !active }
        : { status: active ? 3 : 2 };
      await write(() => service.update({ kind, id: item.id, payload: { ...latest, ...change } }));
      checkSession();
      return { id: item.id, active: !active };
    },
    onSuccess: refreshWrite,
  });

  // Once a write has been observed, a later change belongs to a new snapshot.
  const ready = !writing && query.fetchStatus === "idle";
  const confirmed = pending && ready && query.isSuccess && (pending.uncertain
    ? client.getQueryState(queryKey)?.dataUpdateCount !== pending.reads
    : matchesWrite(kind, query.data, pending));
  useEffect(() => {
    if (confirmed) client.setQueryData(mutationKey, current => current === pending ? null : undefined);
  }, [client, confirmed, mutationKey, pending]);

  const mismatch = pending && ready && !confirmed;
  let warning = "";
  if (query.error?.code === "SESSION_CHANGED") warning = query.error.message;
  else if (query.isPaused) warning = pending
    ? "Đang chờ kết nối để đối chiếu thay đổi. Danh sách sẽ tự tải lại."
    : "Đang chờ kết nối để tải danh sách.";
  else if (query.isError) warning = "Danh sách chưa tải lại được. Hãy làm mới để kiểm tra trước khi tiếp tục.";
  else if (mismatch && pending.uncertain) warning = "Chưa rõ kết quả ghi. Hãy làm mới danh sách để kiểm tra.";
  else if (mismatch && !pending.id) warning = "Phản hồi tạo mục thiếu mã. Hãy làm mới và kiểm tra danh sách trước khi tiếp tục.";
  else if (mismatch && pending.payload) warning = "Danh sách chưa xác nhận nội dung vừa lưu. Hãy làm mới để kiểm tra lại.";
  else if (mismatch) warning = "Danh sách chưa xác nhận trạng thái mới. Hãy làm mới để kiểm tra lại.";
  return {
    check,
    checkRecovery() {
      check();
      if (!mock && !onlineManager.isOnline())
        throw new Error("Chưa thể đối chiếu. Khi có kết nối, hãy tải lại danh sách trước khi lưu.");
    },
    saveOptions: { ...mutationOptions, mutationFn: saveRecord }, refreshWrite, toggle, warning,
    toggleConfirmed: toggle.isSuccess && matchesWrite(kind, query.data, toggle.data),
    async reload() {
      if (query.isPaused) return;
      const result = await query.refetch();
      if (!result.isSuccess) return;
      if (pending && !pending.uncertain && !matchesWrite(kind, result.data, pending)) {
        setReviewed(pending);
      } else {
        toggle.reset();
      }
    },
    acceptCurrent: mismatch && reviewed === pending && query.isSuccess ? () => {
      client.setQueryData(mutationKey, current => current === pending ? null : undefined);
      setReviewed(null);
      toggle.reset();
    } : null,
    isActive: item => activeState(kind, item) === true,
    canToggle: item => activeState(kind, item) !== null,
    blocked: Boolean(warning) || toggle.isPending || !ready,
  };
}

export function useCatalogRecovery(save, query, check) {
  const [checkedCreation, setCheckedCreation] = useState(false);
  const [message, setMessage] = useState("");
  const uncertain = save.isError && isUncertainWrite(save.error);
  async function reconcile() {
    if (!uncertain || query.fetchStatus !== "idle") return false;
    try {
      check();
      const result = await query.refetch();
      check();
      if (!result.isSuccess) {
        setMessage("Chưa tải được danh sách để đối chiếu. Hãy thử tải lại.");
        return false;
      }
      setCheckedCreation(Boolean(save.variables && !save.variables.id));
      save.reset();
      setMessage("Đã tải lại danh sách và giữ bản nháp. Hãy đối chiếu trước khi lưu lại.");
      return true;
    } catch (error) {
      setMessage(error.message);
      return false;
    }
  }
  function clear() {
    setMessage("");
    setCheckedCreation(false);
  }
  return { uncertain, reconcile, reading: query.isFetching, message, checkedCreation, clear };
}
