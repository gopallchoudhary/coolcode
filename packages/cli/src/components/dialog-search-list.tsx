import { useCallback, useRef, useState, type ReactNode } from "react";
import {
	TextAttributes,
	type InputRenderable,
	type ScrollBoxRenderable,
} from "@opentui/core";
import { useKeyboard } from "@opentui/react";
import { useKeyboardLayer } from "../providers/keyboard-layer";
import { useTheme } from "../providers/theme";

const MAX_VISIBLE_ITEMS = 6;

type DialogSearchListProps<T> = {
	items: T[];
	onSelect: (item: T) => void;
	onDelete?: (item: T) => Promise<void>;
	onHighlight?: (item: T) => void;
	filterFn: (item: T, query: string) => boolean;
	renderItem: (item: T, isSelected: boolean) => ReactNode;
	getKey: (item: T) => string;
	placeholder?: string;
	emptyText?: string;
};

export function DialogSearchList<T>({
	items,
	onSelect,
	onDelete,
	onHighlight,
	filterFn,
	renderItem,
	getKey,
	placeholder = "Search",
	emptyText = "No results",
}: DialogSearchListProps<T>) {
	const [index, setSelectedIndex] = useState(0);
	const [confirmKey, setConfirmKey] = useState<string | null>(null);
	const deleting = useRef(false);
	const [searchValue, setSearchValue] = useState("");
	const inputRef = useRef<InputRenderable>(null);
	const scrollRef = useRef<ScrollBoxRenderable>(null);
	const { isTopLayer } = useKeyboardLayer();
	const { colors } = useTheme();

	const handleContentChange = useCallback(() => {
		const text = inputRef.current?.value ?? "";
		setSearchValue(text);
		setConfirmKey(null);
		setSelectedIndex(0);

		const scrollbox = scrollRef.current;
		if (scrollbox) {
			scrollbox.scrollTo(0);
		}
	}, []);

	const filtered = searchValue
		? items.filter((item) => filterFn(item, searchValue))
		: items;

	const visibleHeight = Math.min(filtered.length, MAX_VISIBLE_ITEMS);
	const selectedIndex = Math.max(0, Math.min(index, filtered.length - 1));

	const highlight = (i: number) => {
		const item = filtered[i];
		if (!item) return;
		if (i !== selectedIndex) setConfirmKey(null);
		setSelectedIndex(i);
		onHighlight?.(item);
	};

	useKeyboard((key) => {
		if (!isTopLayer("dialog")) return;

		const item = filtered[selectedIndex];
		if (onDelete && key.ctrl && key.name === "d" && !key.shift && !key.meta) {
			key.preventDefault();
			if (!item || deleting.current || key.repeated || key.eventType !== "press") return;

			const id = getKey(item);
			if (confirmKey !== id) {
				setConfirmKey(id);
				return;
			}

			setConfirmKey(null);
			deleting.current = true;
			void onDelete(item).finally(() => {
				deleting.current = false;
			});
		} else if (key.name === "return" || key.name === "enter") {
			if (item && !deleting.current) onSelect(item);
		} else if (key.name === "up") {
			const next = Math.max(0, selectedIndex - 1);
			highlight(next);
			const sb = scrollRef.current;
			if (sb && next < sb.scrollTop) sb.scrollTo(next);
		} else if (key.name === "down") {
			const next = Math.min(filtered.length - 1, selectedIndex + 1);
			highlight(next);
			const sb = scrollRef.current;
			if (sb && next >= sb.scrollTop + sb.viewport.height) {
				sb.scrollTo(next - sb.viewport.height + 1);
			}
		}
	});

	return (
		<box flexDirection="column" gap={1}>
			<input
				ref={inputRef}
				placeholder={placeholder}
				focused
				onContentChange={handleContentChange}
			/>
			{filtered.length === 0 ? (
				<text attributes={TextAttributes.DIM}>{emptyText}</text>
			) : (
				<scrollbox ref={scrollRef} height={visibleHeight}>
					{filtered.map((item, i) => {
						const isSelected = i === selectedIndex;
						const confirming = isSelected && confirmKey === getKey(item);
						return (
							<box
								key={getKey(item)}
								flexDirection="row"
								height={1}
								overflow="hidden"
								backgroundColor={
									confirming ? colors.error : isSelected ? colors.selection : undefined
								}
								onMouseMove={() => highlight(i)}
								onMouseDown={() => {
									if (!deleting.current) onSelect(item);
								}}
							>
								{confirming ? (
									<text selectable={false} fg="black">
										Click Control + d again to delete.
									</text>
								) : renderItem(item, isSelected)}
							</box>
						);
					})}
				</scrollbox>
			)}
			{onDelete && (
				<box flexDirection="row" gap={1} justifyContent="flex-end">
					<text>delete</text>
					<text attributes={TextAttributes.DIM}>ctrl+d</text>
				</box>
			)}
		</box>
	);
}
