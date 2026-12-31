import { EmitFlags } from "../../enums/emitFlags.js";
import { type CommentKind, type Node } from "../ast/index.ts";
export interface PrintNodeOptions {
    preserveSourceNewlines?: boolean | undefined;
    neverAsciiEscape?: boolean | undefined;
    terminateUnterminatedLiterals?: boolean | undefined;
    emitContext?: EmitContext | undefined;
}
export interface SynthesizedComment {
    kind: CommentKind;
    text: string;
    hasTrailingNewLine: boolean;
    hasLeadingNewLine: boolean;
}
export interface EmitContext {
    setEmitFlags<T extends Node>(node: T, emitFlags: EmitFlags): T;
    getEmitFlags(node: Node): EmitFlags;
    addSyntheticLeadingComment(node: Node, kind: CommentKind, text: string, hasTrailingNewLine: boolean, hasLeadingNewLine: boolean): Node;
    setSyntheticLeadingComments<T extends Node>(node: T, comments: SynthesizedComment[]): T;
    getSyntheticLeadingComments(node: Node): readonly SynthesizedComment[] | undefined;
    addSyntheticTrailingComment(node: Node, kind: CommentKind, text: string, hasTrailingNewLine: boolean, hasLeadingNewLine: boolean): Node;
    setSyntheticTrailingComments<T extends Node>(node: T, comments: SynthesizedComment[]): T;
    getSyntheticTrailingComments(node: Node): readonly SynthesizedComment[] | undefined;
    /**
     * Suppresses emission of the source comments before and after `node`. Comments inside the
     * node are still emitted. `NoLeadingComments` and `NoTrailingComments` hide comments at a
     * node's start and end, including those of descendants sharing that position, so the flags
     * are also added to first and last descendants until one with a source position is reached.
     */
    suppressLeadingAndTrailingComments<T extends Node>(node: T): T;
}
//# sourceMappingURL=printer.d.ts.map