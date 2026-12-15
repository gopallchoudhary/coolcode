import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
	rename?: {
		getTitle: (item: T) => string;
		save: (item: T, title: string) => Promise<boolean>;
	};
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
	rename,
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
	const [editing, setEditing] = useState(false);
	const renameRef = useRef<InputRenderable>(null);
	const saving = useRef(false);
	const [searchValue, setSearchValue] = useState("");
	const inputRef = useRef<InputRenderable>(null);
	const scrollRef = useRef<ScrollBoxRenderable>(null);
	const { isTopLayer, push, pop } = useKeyboardLayer();
	const { colors } = useTheme();

	useEffect(() => {
		if (!editing) return;
		push("rename", () => {
			if (!saving.current) setEditing(false);
			return true;
		});
		const input = renameRef.current;
		if (input) input.setSelection(0, input.value.length);
		return () => pop("rename");
	}, [editing, push, pop]);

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
		if (!item || editing) return;
		if (i !== selectedIndex) setConfirmKey(null);
		setSelectedIndex(i);
		onHighlight?.(item);
	};

	useKeyboard((key) => {
		const item = filtered[selectedIndex];
		if (editing && rename && item) {
			if (saving.current) {
				key.preventDefault();
				return;
			}
			if (key.name === "escape") {
				key.preventDefault();
				setEditing(false);
			} else if (key.name === "return" || key.name === "enter") {
				key.preventDefault();
				const title = renameRef.current?.value.trim();
				if (!title) return;
				if (title === rename.getTitle(item)) {
					setEditing(false);
					return;
				}
				saving.current = true;
				void rename.save(item, title).then((saved) => {
					saving.current = false;
					if (saved) setEditing(false);
				});
			} else if (key.ctrl && (key.name === "d" || key.name === "r")) {
				key.preventDefault();
			}
			return;
		}
		if (!isTopLayer("dialog")) return;

		if (rename && key.ctrl && key.name === "r" && !key.shift && !key.meta) {
			key.preventDefault();
			if (!item || deleting.current || key.repeated || key.eventType !== "press") return;
			setConfirmKey(null);
			setEditing(true);
		} else if (onDelete && key.ctrl && key.name === "d" && !key.shift && !key.meta) {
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
				focused={!editing}
				visible={!editing}
				onContentChange={handleContentChange}
			/>
			{editing && <text>Rename session</text>}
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
									if (!editing && !deleting.current) onSelect(item);
								}}
							>
								{editing && isSelected && rename ? (
									<input
										ref={renameRef}
										focused
										width="100%"
										value={rename.getTitle(item)}
										placeholder="Enter a session title"
										maxLength={100}
										focusedBackgroundColor={colors.selection}
										focusedTextColor="black"
									/>
								) : confirming ? (
									<text selectable={false} fg="black">
										Click Control + d again to delete.
									</text>
								) : renderItem(item, isSelected)}
							</box>
						);
					})}
				</scrollbox>
			)}
			{(rename || onDelete) && (
				<box
					flexDirection="row"
					gap={1}
					justifyContent="flex-end"
					backgroundColor={colors.surface}
					marginX={-4}
					paddingX={4}
					marginBottom={-1}
				>
					{editing ? (
						<>
							<text>save</text>
							<text attributes={TextAttributes.DIM}>enter</text>
							<text>cancel</text>
							<text attributes={TextAttributes.DIM}>esc</text>
						</>
					) : (
						<>
							{rename && <text>rename <span attributes={TextAttributes.DIM}>ctrl+r</span></text>}
							{onDelete && <text>delete <span attributes={TextAttributes.DIM}>ctrl+d</span></text>}
						</>
					)}
				</box>
			)}
		</box>
	);
}
