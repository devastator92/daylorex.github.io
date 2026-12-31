import { EmitFlags } from "../../enums/emitFlags.js";
import { SyntaxKind } from "../../enums/syntaxKind.js";
import { getOriginalNode, } from "../ast/index.js";
import { encodeNode, uint8ArrayToBase64, } from "./node/encoder.js";
import { getRemoteNodeLocation, sourceFileDescriptor, } from "./node/node.js";
/** @internal */
export function encodePrintNode(node, emitContext) {
    let emitNodes;
    let originalFiles;
    let originalNodes;
    const fileIndices = new Map();
    const encoded = encodeNode(node, (node, index) => {
        const original = getOriginalNode(node);
        const location = original !== node ? getRemoteNodeLocation(original) : undefined;
        if (location) {
            let file = fileIndices.get(location.sourceFile);
            if (file === undefined) {
                file = (originalFiles ??= []).push(sourceFileDescriptor(location.sourceFile)) - 1;
                fileIndices.set(location.sourceFile, file);
            }
            (originalNodes ??= {})[index] = { file, index: location.index };
        }
        const emitNode = emitContext?.getEmitNode(node);
        if (emitNode === undefined)
            return;
        (emitNodes ??= {})[index] = {
            emitFlags: emitNode.emitFlags,
            leadingComments: emitNode.leadingComments?.map(c => ({ ...c })),
            trailingComments: emitNode.trailingComments?.map(c => ({ ...c })),
        };
    });
    return { data: uint8ArrayToBase64(encoded), emitNodes, originalFiles, originalNodes };
}
/** @internal */
export function createEmitContext() {
    const emitNodes = new WeakMap();
    function getOrCreateEmitNode(node) {
        let emitNode = emitNodes.get(node);
        if (!emitNode) {
            emitNode = { emitFlags: 0, leadingComments: undefined, trailingComments: undefined };
            emitNodes.set(node, emitNode);
        }
        return emitNode;
    }
    return {
        getEmitNode(node) {
            return emitNodes.get(node);
        },
        setEmitFlags(node, emitFlags) {
            getOrCreateEmitNode(node).emitFlags = emitFlags;
            return node;
        },
        getEmitFlags(node) {
            return emitNodes.get(node)?.emitFlags ?? 0;
        },
        addSyntheticLeadingComment(node, kind, text, hasTrailingNewLine, hasLeadingNewLine) {
            (getOrCreateEmitNode(node).leadingComments ??= []).push({ kind, text, hasTrailingNewLine, hasLeadingNewLine });
            return node;
        },
        setSyntheticLeadingComments(node, comments) {
            getOrCreateEmitNode(node).leadingComments = comments;
            return node;
        },
        getSyntheticLeadingComments(node) {
            return emitNodes.get(node)?.leadingComments;
        },
        addSyntheticTrailingComment(node, kind, text, hasTrailingNewLine, hasLeadingNewLine) {
            (getOrCreateEmitNode(node).trailingComments ??= []).push({ kind, text, hasTrailingNewLine, hasLeadingNewLine });
            return node;
        },
        setSyntheticTrailingComments(node, comments) {
            getOrCreateEmitNode(node).trailingComments = comments;
            return node;
        },
        getSyntheticTrailingComments(node) {
            return emitNodes.get(node)?.trailingComments;
        },
        suppressLeadingAndTrailingComments(node) {
            for (let n = node; n; n = n.pos < 0 ? getFirstChild(n) : undefined) {
                getOrCreateEmitNode(n).emitFlags |= EmitFlags.NoLeadingComments;
            }
            for (let n = node; n; n = n.end < 0 ? getLastChild(n) : undefined) {
                getOrCreateEmitNode(n).emitFlags |= EmitFlags.NoTrailingComments;
            }
            return node;
        },
    };
}
function getFirstChild(node) {
    return node.forEachChild(child => child);
}
function getLastChild(node) {
    let lastChild;
    node.forEachChild(child => {
        if (nodeIsPresent(child))
            lastChild = child;
    }, children => {
        for (let i = children.length - 1; i >= 0; i--) {
            if (nodeIsPresent(children[i])) {
                lastChild = children[i];
                break;
            }
        }
    });
    return lastChild;
}
function nodeIsPresent(node) {
    return node.pos !== node.end || node.pos < 0 || node.kind === SyntaxKind.EndOfFile;
}
//# sourceMappingURL=printer.js.map