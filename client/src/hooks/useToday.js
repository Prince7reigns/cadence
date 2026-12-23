import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteHabitLog,
  getToday,
  upsertHabitLog,
} from '../api/log.api';

function updateHabitInToday(today, habitId, update) {
  if (!today) return today;
  const result = { ...today };
  for (const section of ['doFirst', 'scheduled', 'unscheduled']) {
    result[section] = today[section].map((item) =>
      item.habit.id === habitId ? update(item) : item
    );
  }
  return result;
}

export function useToday(date) {
  const [today, setToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const response = await getToday(date);
      if (requestId.current === currentRequestId) setToday(response);
      return true;
    } catch (requestError) {
      if (requestId.current === currentRequestId) setError(
        requestError.response?.data?.error?.message ||
          'Unable to load today. Check your connection and retry.'
      );
      return false;
    } finally {
      if (requestId.current === currentRequestId) setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    let active = true;

    async function loadToday() {
      try {
        const response = await getToday(date);
        if (active && requestId.current === currentRequestId) {
          setToday(response);
          setError('');
        }
      } catch (requestError) {
        if (active && requestId.current === currentRequestId) {
          setError(
            requestError.response?.data?.error?.message ||
              'Unable to load today. Check your connection and retry.'
          );
        }
      } finally {
        if (active && requestId.current === currentRequestId) {
          setLoading(false);
        }
      }
    }

    loadToday();
    return () => {
      active = false;
    };
  }, [date]);

  const saveStatus = useCallback(async (item, status, note = '') => {
    const previousLog = item.log;
    const previousBudget = item.freezeBudget;
    const wasFrozen = previousLog?.status === 'frozen';
    const becomesFrozen = status === 'frozen';
    const freezeDelta = Number(becomesFrozen) - Number(wasFrozen);
    const optimisticLog = {
      id: previousLog?.id || `pending-${item.habit.id}`,
      habitId: item.habit.id,
      date,
      status,
      note,
    };

    setToday((current) =>
      updateHabitInToday(current, item.habit.id, (currentItem) => ({
        ...currentItem,
        log: optimisticLog,
        freezeBudget: {
          ...currentItem.freezeBudget,
          used: Math.max(0, currentItem.freezeBudget.used + freezeDelta),
          remaining: Math.max(
            0,
            currentItem.freezeBudget.remaining - freezeDelta
          ),
        },
      }))
    );

    try {
      const response = await upsertHabitLog({
        habitId: item.habit.id,
        date,
        status,
        note,
      });
      setToday((current) =>
        updateHabitInToday(current, item.habit.id, (currentItem) => ({
          ...currentItem,
          log: response.log,
          freezeBudget: response.freezeBudget,
        }))
      );
      return response;
    } catch (requestError) {
      setToday((current) =>
        updateHabitInToday(current, item.habit.id, (currentItem) => ({
          ...currentItem,
          log: previousLog,
          freezeBudget: previousBudget,
        }))
      );
      throw requestError;
    }
  }, [date]);

  const clearStatus = useCallback(async (item) => {
    const previousLog = item.log;
    const previousBudget = item.freezeBudget;
    const wasFrozen = previousLog?.status === 'frozen';
    const targetDate = date;

    setToday((current) =>
      updateHabitInToday(current, item.habit.id, (currentItem) => ({
        ...currentItem,
        log: null,
        freezeBudget: {
          ...currentItem.freezeBudget,
          used: Math.max(0, currentItem.freezeBudget.used - Number(wasFrozen)),
          remaining: Math.min(
            currentItem.freezeBudget.limit,
            currentItem.freezeBudget.remaining + Number(wasFrozen)
          ),
        },
      }))
    );

    try {
      const response = await deleteHabitLog(item.habit.id, targetDate);
      setToday((current) =>
        updateHabitInToday(current, item.habit.id, (currentItem) => ({
          ...currentItem,
          log: null,
          freezeBudget: response.freezeBudget,
        }))
      );
      return response;
    } catch (requestError) {
      setToday((current) =>
        updateHabitInToday(current, item.habit.id, (currentItem) => ({
          ...currentItem,
          log: previousLog,
          freezeBudget: previousBudget,
        }))
      );
      throw requestError;
    }
  }, [date]);

  const removeHabit = useCallback((habitId) => {
    setToday((current) => {
      if (!current) return current;
      return {
        ...current,
        doFirst: current.doFirst.filter((item) => item.habit.id !== habitId),
        scheduled: current.scheduled.filter((item) => item.habit.id !== habitId),
        unscheduled: current.unscheduled.filter((item) => item.habit.id !== habitId),
      };
    });
  }, []);

  const activeLoading = loading || Boolean(today && today.date !== date);

  return {
    today,
    loading: activeLoading,
    error,
    refresh,
    saveStatus,
    clearStatus,
    removeHabit,
  };
}
